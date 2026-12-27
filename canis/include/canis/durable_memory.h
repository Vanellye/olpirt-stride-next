#ifndef CANIS_DURABLE_MEMORY_H
#define CANIS_DURABLE_MEMORY_H
#include <string>
#include <mutex>
#include <vector>
namespace canis { namespace memory {
struct Record { std::string scope,conversation_id,actor,payload; unsigned long long sequence; };
typedef std::vector<unsigned char> Bytes;
class JournalBackend { public: virtual ~JournalBackend(){}; virtual bool read_all(std::vector<Bytes>* frames)=0; virtual bool append(const Bytes& frame)=0; virtual bool replace_all(const std::vector<Bytes>& frames)=0; };
class AeadKeyProvider {
 public: virtual ~AeadKeyProvider(){}
 virtual bool seal(const std::string& scope,const Bytes& plaintext,const Bytes& aad,Bytes* ciphertext)=0;
 virtual bool open(const std::string& scope,const Bytes& ciphertext,const Bytes& aad,Bytes* plaintext)=0;
 virtual bool destroy_scope_key(const std::string& scope)=0;
};
class ConsentProvider { public: virtual ~ConsentProvider(){}; virtual bool granted(const std::string& scope)const=0; };
class PosixJournalBackend:public JournalBackend {
 public: explicit PosixJournalBackend(const std::string& path);
 bool read_all(std::vector<Bytes>* frames); bool append(const Bytes& frame); bool replace_all(const std::vector<Bytes>& frames);
 private: std::string path_;
};
class EncryptedMemoryStore {
 public:
 EncryptedMemoryStore(JournalBackend* journal,AeadKeyProvider* keys,const ConsentProvider* consent);
 bool append(const std::string& scope,const std::string& conversation_id,const std::string& actor,const std::string& payload);
 bool read_scope(const std::string& scope,std::vector<Record>* out);
 bool erase_scope(const std::string& scope);
 private:
 JournalBackend* journal_; AeadKeyProvider* keys_; const ConsentProvider* consent_; std::mutex mutex_;
 bool decode_frame(const Bytes& frame,Record* record,Bytes* aad);
 bool encode_record(const Record& record,Bytes* plaintext);
};
} }
#endif
