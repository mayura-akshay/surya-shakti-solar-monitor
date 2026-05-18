package suryashakti.app;

import android.app.DownloadManager;
import android.content.Context;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.util.Base64;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileOutputStream;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onStart() {
        super.onStart();

        // Configure the WebView after the bridge is initialized
        WebView webView = getBridge().getWebView();
        if (webView != null) {
            // 0. Clear cache to avoid stale assets
            webView.clearCache(true);

            // 0.1 Set User Agent to avoid "Disallowed User Agent" error
            webView.getSettings().setUserAgentString("Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Mobile Safari/537.36");

            // 1. Enable DOM Storage (REQUIRED FOR FIREBASE PERSISTENCE)
            webView.getSettings().setDomStorageEnabled(true);
            webView.getSettings().setJavaScriptEnabled(true);
            webView.getSettings().setDatabaseEnabled(true);

            // Handle Edge-to-Edge window insets
            ViewCompat.setOnApplyWindowInsetsListener(webView, (v, insets) -> {
                Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
                v.setPadding(0, systemBars.top, 0, systemBars.bottom);
                return insets;
            });

            // 2. Block Geolocation prompts (handled manually in settings)
            webView.setWebChromeClient(new WebChromeClient() {
                @Override
                public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                    callback.invoke(origin, false, false);
                }
            });

            // 3. Setup Download Listener for CSV/PDF Exports
            webView.setDownloadListener((url, userAgent, contentDisposition, mimetype, contentLength) -> {

                // Handle Data URIs (Blob exports)
                if (url.startsWith("data:")) {
                    try {
                        String base64Data = url.substring(url.indexOf(",") + 1);
                        byte[] decodedBytes = Base64.decode(base64Data, Base64.DEFAULT);

                        String fileName = "export_report.pdf";
                        if (contentDisposition != null && contentDisposition.contains("filename=")) {
                            fileName = contentDisposition.split("filename=")[1].replace("\"", "");
                        } else if (mimetype != null && mimetype.contains("csv")) {
                            fileName = "export_report.csv";
                        }

                        File downloadsFolder = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                        File file = new File(downloadsFolder, fileName);
                        try (FileOutputStream os = new FileOutputStream(file)) {
                            os.write(decodedBytes);
                            os.flush();
                        }
                        Toast.makeText(this, "Saved to Downloads: " + fileName, Toast.LENGTH_LONG).show();
                    } catch (Exception e) {
                        Toast.makeText(this, "Download failed: " + e.getMessage(), Toast.LENGTH_LONG).show();
                    }
                } else {
                    // Handle standard URL downloads
                    DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
                    request.setMimeType(mimetype);
                    request.addRequestHeader("cookie", CookieManager.getInstance().getCookie(url));
                    request.addRequestHeader("User-Agent", userAgent);
                    request.setDescription("Downloading file...");
                    request.setTitle("Solar Report");
                    request.allowScanningByMediaScanner();
                    request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "Report_" + System.currentTimeMillis());

                    DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                    if (dm != null) {
                        dm.enqueue(request);
                    }
                    Toast.makeText(this, "Downloading File", Toast.LENGTH_LONG).show();
                }
            });
        }
    }
}
