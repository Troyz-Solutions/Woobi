package com.example.aurawardrobe

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.provider.MediaStore
import android.util.Log
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import android.view.View
import android.view.WindowManager
import androidx.webkit.WebViewAssetLoader

class MainActivity : ComponentActivity() {
    private var webView: WebView? = null
    private var filePathCallback: ValueCallback<Array<Uri>>? = null

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            val data = result.data
            val results = WebChromeClient.FileChooserParams.parseResult(result.resultCode, data)
            filePathCallback?.onReceiveValue(results)
        } else {
            filePathCallback?.onReceiveValue(null)
        }
        filePathCallback = null
    }

    private val cameraPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { permissions ->
        val cameraGranted = permissions[android.Manifest.permission.CAMERA] ?: false
        Log.d(TAG, "Camera permission callback: granted = $cameraGranted")
    }

    companion object {
        private const val TAG = "WoobiWebView"
        private const val SPLASH_BG = "#FAF6EF"
        private const val LIGHT_BG = "#FAF6EF"
        private const val DARK_BG = "#140E11"
    }

    class AndroidThemeBridge(private val activity: MainActivity) {
        @JavascriptInterface
        fun onThemeChanged(theme: String) {
            activity.runOnUiThread {
                activity.applyTheme(theme)
            }
        }

        @JavascriptInterface
        fun exitApp() {
            activity.runOnUiThread {
                activity.finishAffinity()
            }
        }
    }

    fun applyTheme(theme: String) {
        val isDark = if (theme == "system") {
            (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        } else {
            theme == "dark"
        }

        val insetsController = WindowCompat.getInsetsController(window, window.decorView)
        insetsController.isAppearanceLightStatusBars = !isDark
        insetsController.isAppearanceLightNavigationBars = !isDark

        val bgColor = Color.parseColor(if (isDark) DARK_BG else LIGHT_BG)
        window.decorView.setBackgroundColor(bgColor)
        webView?.setBackgroundColor(bgColor)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        val isSystemDark = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = !isSystemDark
            isAppearanceLightNavigationBars = !isSystemDark
        }
        val initBg = Color.parseColor(SPLASH_BG)
        window.decorView.setBackgroundColor(initBg)

        // Request runtime Camera permission if needed for taking photos
        if (ContextCompat.checkSelfPermission(this, android.Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            cameraPermissionLauncher.launch(arrayOf(android.Manifest.permission.CAMERA))
        }

        // Enable Chrome remote debugging: open chrome://inspect in desktop Chrome
        WebView.setWebContentsDebuggingEnabled(true)
        // Hardware acceleration enabled for silky-smooth WebView rendering
        window.setFlags(
            WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
            WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED
        )

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        var lastTopDp = 0f
        var lastBottomDp = 0f
        fun pushAndroidInsets(wv: WebView?, topDp: Float, bottomDp: Float) {
            wv?.post {
                val js = """
                    (function(){
                      var r = document.documentElement;
                      if (!r) return;
                      r.style.setProperty('--android-inset-top', '${topDp}px');
                      r.style.setProperty('--android-inset-bottom', '${bottomDp}px');
                    })();
                """.trimIndent()
                wv.evaluateJavascript(js, null)
            }
        }

        val view = WebView(this).apply {
            setLayerType(View.LAYER_TYPE_HARDWARE, null)
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(initBg)
            overScrollMode = View.OVER_SCROLL_NEVER
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                allowFileAccess = true
                allowContentAccess = true
                allowFileAccessFromFileURLs = true
                allowUniversalAccessFromFileURLs = true
                useWideViewPort = true
                loadWithOverviewMode = true
                cacheMode = WebSettings.LOAD_DEFAULT
                mediaPlaybackRequiresUserGesture = false
            }

            addJavascriptInterface(AndroidThemeBridge(this@MainActivity), "AndroidBridge")
            addJavascriptInterface(AndroidThemeBridge(this@MainActivity), "AndroidThemeBridge")

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView?,
                    request: WebResourceRequest?
                ): WebResourceResponse? {
                    if (request != null) {
                        val uri = request.url
                        // 1. Direct match with WebViewAssetLoader
                        var response = assetLoader.shouldInterceptRequest(uri)
                        if (response != null) return response

                        // 2. Handle double "/assets/assets/" relative resolution
                        val rawPath = uri.path ?: ""
                        if (rawPath.startsWith("/assets/assets/")) {
                            val collapsedPath = rawPath.replaceFirst("/assets/assets/", "/assets/")
                            val collapsedUri = uri.buildUpon().path(collapsedPath).build()
                            response = assetLoader.shouldInterceptRequest(collapsedUri)
                            if (response != null) return response
                        }

                        // 3. Fallback: Check if the last path segment exists directly in Android assets
                        val fileName = uri.lastPathSegment
                        if (!fileName.isNullOrEmpty()) {
                            val mimeType = when {
                                fileName.endsWith(".glb", true) -> "model/gltf-binary"
                                fileName.endsWith(".gltf", true) -> "model/gltf+json"
                                fileName.endsWith(".bin", true) -> "application/octet-stream"
                                fileName.endsWith(".jpg", true) || fileName.endsWith(".jpeg", true) -> "image/jpeg"
                                fileName.endsWith(".png", true) -> "image/png"
                                fileName.endsWith(".webp", true) -> "image/webp"
                                fileName.endsWith(".js", true) || fileName.endsWith(".mjs", true) -> "text/javascript"
                                fileName.endsWith(".wasm", true) -> "application/wasm"
                                fileName.endsWith(".tflite", true) || fileName.endsWith(".task", true) ||
                                    fileName.endsWith(".data", true) || fileName.endsWith(".binarypb", true) -> "application/octet-stream"
                                fileName.endsWith(".woff2", true) -> "font/woff2"
                                fileName.endsWith(".txt", true) -> "text/plain"
                                fileName.endsWith(".css", true) -> "text/css"
                                fileName.endsWith(".html", true) -> "text/html"
                                else -> "application/octet-stream"
                            }
                            try {
                                val inputStream = assets.open(fileName)
                                return WebResourceResponse(mimeType, "UTF-8", inputStream)
                            } catch (_: Exception) {
                                try {
                                    val subInputStream = assets.open("assets/$fileName")
                                    return WebResourceResponse(mimeType, "UTF-8", subInputStream)
                                } catch (_: Exception) {}
                            }
                        }
                    }
                    return super.shouldInterceptRequest(view, request)
                }

                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    pushAndroidInsets(view, lastTopDp, lastBottomDp)
                }

                override fun onReceivedError(
                    view: WebView?,
                    request: WebResourceRequest?,
                    error: WebResourceError?
                ) {
                    super.onReceivedError(view, request, error)
                    Log.e(TAG, "Resource loading error: ${request?.url} - ${error?.description}")
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                    consoleMessage?.let {
                        Log.d(TAG, "[${it.messageLevel()}] ${it.message()} (${it.sourceId()}:${it.lineNumber()})")
                    }
                    return true
                }

                override fun onPermissionRequest(request: PermissionRequest?) {
                    Log.d(TAG, "WebView permission requested: ${request?.resources?.joinToString()}")
                    runOnUiThread {
                        request?.grant(request.resources)
                    }
                }

                override fun onShowFileChooser(
                    webView: WebView?,
                    filePathCallback: ValueCallback<Array<Uri>>?,
                    fileChooserParams: FileChooserParams?
                ): Boolean {
                    this@MainActivity.filePathCallback?.onReceiveValue(null)
                    this@MainActivity.filePathCallback = filePathCallback

                    val isCapture = fileChooserParams?.isCaptureEnabled ?: false
                    val pickIntent = Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "image/*"
                    }

                    val takePictureIntent = Intent(MediaStore.ACTION_IMAGE_CAPTURE)
                    val chooserIntent: Intent

                    if (isCapture) {
                        chooserIntent = Intent.createChooser(takePictureIntent, "Take Photo").apply {
                            putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(pickIntent))
                        }
                    } else {
                        chooserIntent = Intent.createChooser(pickIntent, "Select Image").apply {
                            putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(takePictureIntent))
                        }
                    }

                    try {
                        fileChooserLauncher.launch(chooserIntent)
                    } catch (e: Exception) {
                        Log.e(TAG, "Error launching file chooser", e)
                        try {
                            fileChooserLauncher.launch(pickIntent)
                        } catch (e2: Exception) {
                            this@MainActivity.filePathCallback = null
                            return false
                        }
                    }
                    return true
                }
            }

            loadUrl("https://appassets.androidplatform.net/assets/index.html")
        }
        webView = view
        setContentView(view)

        ViewCompat.setOnApplyWindowInsetsListener(view) { v, windowInsets ->
            val bars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val density = v.resources.displayMetrics.density.coerceAtLeast(1f)
            lastTopDp = bars.top / density
            lastBottomDp = bars.bottom / density
            pushAndroidInsets(webView, lastTopDp, lastBottomDp)
            WindowInsetsCompat.CONSUMED
        }
        ViewCompat.requestApplyInsets(view)

        // Modern Android 13/14/15 OnBackPressedDispatcher callback for gesture & hardware back buttons
        onBackPressedDispatcher.addCallback(this, object : androidx.activity.OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val wv = webView ?: return
                val backJs = """
                    (function(){
                      if (window.app && typeof window.app.handleHardwareBack === 'function') {
                        return window.app.handleHardwareBack();
                      }
                      return 'unhandled';
                    })();
                """.trimIndent()
                wv.evaluateJavascript(backJs) { result ->
                    if (result != null && result.contains("exit")) {
                        finishAffinity()
                        return@evaluateJavascript
                    }
                    if (result != null && result.contains("handled")) {
                        return@evaluateJavascript
                    }
                    if (wv.canGoBack()) {
                        wv.goBack()
                    } else {
                        finishAffinity()
                    }
                }
            }
        })
    }

    override fun onBackPressed() {
        val wv = webView
        if (wv != null) {
            val backJs = """
                (function(){
                  if (window.app && typeof window.app.handleHardwareBack === 'function') {
                    return window.app.handleHardwareBack();
                  }
                  return 'unhandled';
                })();
            """.trimIndent()
            wv.evaluateJavascript(backJs) { result ->
                if (result != null && result.contains("exit")) {
                    finishAffinity()
                    return@evaluateJavascript
                }
                if (result != null && result.contains("handled")) {
                    return@evaluateJavascript
                }
                if (wv.canGoBack()) {
                    wv.goBack()
                } else {
                    finishAffinity()
                }
            }
        } else {
            finishAffinity()
        }
    }

    override fun onPause() {
        super.onPause()
        webView?.onPause()
        webView?.pauseTimers()
    }

    override fun onResume() {
        super.onResume()
        webView?.onResume()
        webView?.resumeTimers()
    }

    override fun onDestroy() {
        webView?.destroy()
        webView = null
        super.onDestroy()
    }
}
