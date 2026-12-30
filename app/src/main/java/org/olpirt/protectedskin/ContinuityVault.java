package org.olpirt.protectedskin;

import android.content.Context;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

/**
 * Local-only, append-only source archive.
 *
 * Archives are stored in app-private internal storage. Existing snapshots are
 * never overwritten. A restore is returned as bytes to the caller; this class
 * never writes into a project or replaces a live source file.
 */
public final class ContinuityVault {
    private static final int MAGIC = 0x50535631; // PSV1
    private static final int FORMAT_VERSION = 1;
    private static final String DIRECTORY = "continuity-vault";

    public static final class Record {
        public final String id;
        public final String originalPath;
        public final long archivedAt;
        public final String sha256;
        public final long byteCount;

        private Record(String id, String originalPath, long archivedAt,
                       String sha256, long byteCount) {
            this.id = id;
            this.originalPath = originalPath;
            this.archivedAt = archivedAt;
            this.sha256 = sha256;
            this.byteCount = byteCount;
        }
    }

    public static final class Snapshot {
        public final Record record;
        public final byte[] source;

        private Snapshot(Record record, byte[] source) {
            this.record = record;
            this.source = source;
        }
    }

    private final File root;

    public ContinuityVault(Context context) throws IOException {
        root = new File(context.getFilesDir(), DIRECTORY);
        if (!root.exists() && !root.mkdirs()) {
            throw new IOException("Unable to create private continuity vault");
        }
        if (!root.isDirectory()) {
            throw new IOException("Continuity vault path is not a directory");
        }
    }

    /** Stores an immutable source snapshot and returns its integrity metadata. */
    public synchronized Record archive(String originalPath, byte[] source) throws IOException {
        if (originalPath == null || originalPath.trim().isEmpty()) {
            throw new IllegalArgumentException("Original source path is required");
        }
        if (source == null) throw new IllegalArgumentException("Source bytes are required");

        long archivedAt = System.currentTimeMillis();
        String digest = sha256(source);
        String id = archivedAt + "-" + digest.substring(0, 16);
        File target = new File(root, id + ".psv");
        if (target.exists()) throw new IOException("Snapshot already exists; refusing overwrite");

        File temp = new File(root, id + ".tmp");
        try (FileOutputStream file = new FileOutputStream(temp);
             DataOutputStream out = new DataOutputStream(file)) {
            out.writeInt(MAGIC);
            out.writeInt(FORMAT_VERSION);
            out.writeUTF(originalPath);
            out.writeLong(archivedAt);
            out.writeUTF(digest);
            out.writeInt(source.length);
            out.write(source);
            out.flush();
            file.getFD().sync();
        } catch (IOException e) {
            // A failed temporary write is not treated as a valid archive.
            //noinspection ResultOfMethodCallIgnored
            temp.delete();
            throw e;
        }

        if (!temp.renameTo(target)) {
            //noinspection ResultOfMethodCallIgnored
            temp.delete();
            throw new IOException("Unable to finalize source snapshot");
        }
        return new Record(id, originalPath, archivedAt, digest, source.length);
    }

    /** Lists validly named snapshots, newest first. Full integrity is checked on read. */
    public synchronized List<Record> list() {
        File[] files = root.listFiles((dir, name) -> name.endsWith(".psv"));
        List<Record> records = new ArrayList<>();
        if (files == null) return records;
        for (File file : files) {
            try {
                records.add(read(file).record);
            } catch (IOException ignored) {
                // Corrupt entries remain on disk for forensic inspection; do not hide
                // the fact that they exist from callers by silently deleting them.
                records.add(new Record(file.getName(), "[unreadable snapshot]",
                        file.lastModified(), "INTEGRITY_CHECK_FAILED", file.length()));
            }
        }
        Collections.sort(records, (a, b) -> Long.compare(b.archivedAt, a.archivedAt));
        return records;
    }

    /** Reads a snapshot and verifies its SHA-256 before returning source bytes. */
    public synchronized Snapshot recover(String id) throws IOException {
        if (id == null || !id.matches("[0-9]+-[0-9a-f]{16}")) {
            throw new IllegalArgumentException("Invalid snapshot identifier");
        }
        File file = new File(root, id + ".psv");
        if (!file.isFile()) throw new IOException("Snapshot not found");
        return read(file);
    }

    private Snapshot read(File file) throws IOException {
        byte[] encoded;
        try (FileInputStream in = new FileInputStream(file);
             ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int count;
            while ((count = in.read(buffer)) != -1) bytes.write(buffer, 0, count);
            encoded = bytes.toByteArray();
        }

        try (DataInputStream in = new DataInputStream(new ByteArrayInputStream(encoded))) {
            if (in.readInt() != MAGIC) throw new IOException("Unknown snapshot format");
            if (in.readInt() != FORMAT_VERSION) throw new IOException("Unsupported snapshot version");
            String path = in.readUTF();
            long timestamp = in.readLong();
            String expectedDigest = in.readUTF();
            int length = in.readInt();
            if (length < 0 || length > encoded.length) throw new IOException("Invalid source length");
            byte[] source = new byte[length];
            in.readFully(source);
            if (in.available() != 0) throw new IOException("Unexpected trailing snapshot data");
            String actualDigest = sha256(source);
            if (!actualDigest.equals(expectedDigest)) throw new IOException("Snapshot integrity check failed");
            String fileId = file.getName().substring(0, file.getName().length() - 4);
            return new Snapshot(new Record(fileId, path, timestamp, actualDigest, length), source);
        } catch (NoSuchAlgorithmException e) {
            throw new IOException("SHA-256 unavailable", e);
        }
    }

    private static String sha256(byte[] data) throws IOException {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(data);
            StringBuilder hex = new StringBuilder(digest.length * 2);
            for (byte value : digest) hex.append(String.format(java.util.Locale.ROOT, "%02x", value & 0xff));
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IOException("SHA-256 unavailable", e);
        }
    }
}
