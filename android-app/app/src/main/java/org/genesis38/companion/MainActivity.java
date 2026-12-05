package org.genesis38.companion;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    public static final String EXTRA_PET_ID = "genesis38.pet_id";
    private static final int FILE_CHOOSER_REQUEST = 38;
    private static final int OVERLAY_PERMISSION_REQUEST = 39;
    private WebView webView;
    private ValueCallback<Uri[]> fileChooserCallback;
    private final ExecutorService network = Executors.newSingleThreadExecutor();

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        setContentView(webView);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setAllowFileAccess(true);
        webView.getSettings().setAllowContentAccess(true);
        webView.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        webView.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("appassets.androidplatform.net".equals(uri.getHost()) && uri.getPath() != null && uri.getPath().startsWith("/assets/")) {
                    String assetPath = uri.getPath().substring("/assets/".length());
                    try {
                        String mime = assetPath.endsWith(".html") ? "text/html"
                            : assetPath.endsWith(".css") ? "text/css"
                            : assetPath.endsWith(".js") ? "application/javascript"
                            : assetPath.endsWith(".json") ? "application/json" : "text/plain";
                        return new WebResourceResponse(mime, "UTF-8", getAssets().open(assetPath));
                    } catch (Exception ignored) { return new WebResourceResponse("text/plain", "UTF-8", null); }
                }
                return super.shouldInterceptRequest(view, request);
            }
            @Override public void onPageFinished(WebView view, String url) { super.onPageFinished(view,url); selectPendingPet(); }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String scheme = request.getUrl().getScheme();
                return !("https".equalsIgnoreCase(scheme));
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileChooserCallback != null) fileChooserCallback.onReceiveValue(null);
                fileChooserCallback = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"text/plain", "text/markdown", "text/csv", "application/json"});
                try { startActivityForResult(intent, FILE_CHOOSER_REQUEST); }
                catch (Exception error) { fileChooserCallback = null; callback.onReceiveValue(null); return false; }
                return true;
            }
        });
        webView.addJavascriptInterface(new NativeBridge(), "AndroidBridge");
        if (savedInstanceState != null) webView.restoreState(savedInstanceState);
        else webView.loadUrl("https://appassets.androidplatform.net/assets/genesis38/index.html");
    }

    private void selectPendingPet(){String pet=getIntent().getStringExtra(EXTRA_PET_ID);if(pet!=null&&webView!=null)webView.evaluateJavascript("if(window.GenesisSelectPet)window.GenesisSelectPet("+JSONObject.quote(pet)+")",null);}

    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);selectPendingPet();}

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if(requestCode==OVERLAY_PERMISSION_REQUEST){if(Build.VERSION.SDK_INT<23||Settings.canDrawOverlays(this)){android.content.SharedPreferences p=getSharedPreferences("genesis38-floating",MODE_PRIVATE);startFloatingService(p.getString("petId","001"),p.getString("petName","Lûmi"),p.getString("petIcon","🦊"));}return;}
        if (requestCode != FILE_CHOOSER_REQUEST || fileChooserCallback == null) return;
        Uri[] results = null;
        if (resultCode == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                int count = data.getClipData().getItemCount();
                results = new Uri[count];
                for (int i = 0; i < count; i++) results[i] = data.getClipData().getItemAt(i).getUri();
            } else if (data.getData() != null) results = new Uri[]{data.getData()};
        }
        fileChooserCallback.onReceiveValue(results);
        fileChooserCallback = null;
    }

    private void startFloatingService(String id,String name,String icon){Intent service=new Intent(this,FloatingAgentService.class);service.putExtra("petId",id);service.putExtra("petName",name);service.putExtra("petIcon",icon);if(Build.VERSION.SDK_INT>=26)startForegroundService(service);else startService(service);}

    private static String readAll(InputStream input) throws Exception {
        if (input == null) return "";
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        int n;
        while ((n = input.read(buffer)) != -1) out.write(buffer, 0, n);
        return out.toString("UTF-8");
    }

    private final class NativeBridge {
        @JavascriptInterface public void chat(String endpoint, String model, String messagesJson, String callbackId) {
            network.execute(() -> {
                String answer = null;
                String failure = null;
                HttpURLConnection connection = null;
                try {
                    URL url = new URL(endpoint);
                    String protocol = url.getProtocol();
                    String host = url.getHost();
                    if (!"http".equalsIgnoreCase(protocol) && !"https".equalsIgnoreCase(protocol))
                        throw new IllegalArgumentException("Endpoint must use HTTP or HTTPS.");
                    boolean loopback = "localhost".equalsIgnoreCase(host) || "127.0.0.1".equals(host) || "::1".equals(host);
                    if ("http".equalsIgnoreCase(protocol) && !loopback)
                        throw new IllegalArgumentException("HTTP is allowed only for localhost. Use HTTPS for a LAN model endpoint.");
                    JSONObject body = new JSONObject();
                    body.put("model", model);
                    body.put("stream", false);
                    body.put("messages", new JSONArray(messagesJson));
                    connection = (HttpURLConnection) url.openConnection();
                    connection.setRequestMethod("POST");
                    connection.setConnectTimeout(15000);
                    connection.setReadTimeout(90000);
                    connection.setDoOutput(true);
                    connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                    byte[] payload = body.toString().getBytes(StandardCharsets.UTF_8);
                    try (OutputStream output = connection.getOutputStream()) { output.write(payload); }
                    int status = connection.getResponseCode();
                    InputStream stream = status >= 200 && status < 300 ? connection.getInputStream() : connection.getErrorStream();
                    String raw = readAll(stream);
                    if (status < 200 || status >= 300) throw new IllegalStateException("Local model HTTP " + status + ": " + raw);
                    JSONObject response = new JSONObject(raw);
                    JSONArray choices = response.optJSONArray("choices");
                    if (choices != null && choices.length() > 0) {
                        JSONObject message = choices.getJSONObject(0).optJSONObject("message");
                        if (message != null) answer = message.optString("content", "");
                    }
                    if (answer == null || answer.trim().isEmpty()) {
                        JSONObject message = response.optJSONObject("message");
                        if (message != null) answer = message.optString("content", "");
                    }
                    if (answer == null || answer.trim().isEmpty()) throw new IllegalStateException("The local model returned an empty response.");
                } catch (Exception error) {
                    failure = error instanceof java.net.ConnectException ? "Cannot connect to the local model at " + endpoint + ". Check that llama-server is already listening in Termux. Do not start a second server if port 11434 is occupied. Verify with: curl http://127.0.0.1:11434/v1/models" : (error.getMessage() == null ? "Local model request failed." : error.getMessage());
                } finally {
                    if (connection != null) connection.disconnect();
                }
                final String result = answer;
                final String error = failure;
                webView.post(() -> webView.evaluateJavascript(
                    "window.onNativeAiResponse(" + JSONObject.quote(callbackId) + "," +
                    (result == null ? "null" : JSONObject.quote(result)) + "," +
                    (error == null ? "null" : JSONObject.quote(error)) + ")", null));
            });
        }


        @JavascriptInterface public void quantumRequest(String endpoint,String method,String body,String callbackId) {
            network.execute(() -> {
                String raw = null, failure = null;
                HttpURLConnection connection = null;
                try {
                    URL url = new URL(endpoint);
                    String protocol = url.getProtocol(), host = url.getHost();
                    if (!"https".equalsIgnoreCase(protocol) &&
                        !("http".equalsIgnoreCase(protocol) && ("localhost".equalsIgnoreCase(host) || "127.0.0.1".equals(host) || "::1".equals(host))))
                        throw new IllegalArgumentException("Quantum broker must use HTTPS, or HTTP on localhost only.");
                    String verb = method == null ? "GET" : method.toUpperCase(java.util.Locale.ROOT);
                    if (!"GET".equals(verb) && !"POST".equals(verb)) throw new IllegalArgumentException("Unsupported broker method.");
                    connection = (HttpURLConnection) url.openConnection();
                    connection.setRequestMethod(verb);
                    connection.setConnectTimeout(12000);
                    connection.setReadTimeout(90000);
                    connection.setRequestProperty("Accept", "application/json");
                    if ("POST".equals(verb)) {
                        if (body == null || body.length() > 60000) throw new IllegalArgumentException("Quantum request body is empty or too large.");
                        connection.setDoOutput(true);
                        connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                        try (OutputStream output = connection.getOutputStream()) { output.write(body.getBytes(StandardCharsets.UTF_8)); }
                    }
                    int status = connection.getResponseCode();
                    InputStream stream = status >= 200 && status < 300 ? connection.getInputStream() : connection.getErrorStream();
                    raw = readAll(stream);
                    if (status < 200 || status >= 300) throw new IllegalStateException("Quantum broker HTTP " + status + ": " + raw);
                } catch (Exception error) {
                    failure = error.getMessage() == null ? "Quantum broker request failed." : error.getMessage();
                } finally { if (connection != null) connection.disconnect(); }
                final String result = raw, error = failure;
                webView.post(() -> webView.evaluateJavascript(
                    "window.onNativeQuantumResponse(" + JSONObject.quote(callbackId) + "," +
                    (result == null ? "null" : JSONObject.quote(result)) + "," +
                    (error == null ? "null" : JSONObject.quote(error)) + ")", null));
            });
        }

        @JavascriptInterface public void floatAgent(String id,String name,String icon,String systemPrompt,String endpoint,String model){android.content.SharedPreferences prefs=getSharedPreferences("genesis38-floating",MODE_PRIVATE);prefs.edit().putString("petId",id).putString("petName",name).putString("petIcon",icon).putString("systemPrompt_"+id,systemPrompt).putString("endpoint",endpoint).putString("model",model).apply();runOnUiThread(()->{if(Build.VERSION.SDK_INT>=23&&!Settings.canDrawOverlays(MainActivity.this)){Intent permission=new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName()));startActivityForResult(permission,OVERLAY_PERMISSION_REQUEST);}else startFloatingService(id,name,icon);});}

        @JavascriptInterface public void openAtelier(String rawUrl) {
            try {
                URL url = new URL(rawUrl);
                if (!"https".equalsIgnoreCase(url.getProtocol())) return;
                webView.post(() -> webView.loadUrl(url.toString()));
            } catch (Exception ignored) { }
        }

        @JavascriptInterface public String version() { return "1.5.3"; }
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override protected void onDestroy() {
        network.shutdownNow();
        if (webView != null) { webView.removeJavascriptInterface("AndroidBridge"); webView.destroy(); }
        super.onDestroy();
    }
}
