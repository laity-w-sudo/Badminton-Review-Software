package com.laity.badminton.review;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import android.database.Cursor;
import java.io.*;
import java.util.*;

public final class ReviewActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String RELEASE = "https://github.com/laity-w-sudo/Badminton-Review-Software/releases/download/v";
    private static final String APK = "application/vnd.android.package-archive";
    private WebView web;
    private ValueCallback<Uri[]> picker;
    private DownloadManager downloads;
    private SharedPreferences prefs;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean resumed;
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        downloads = (DownloadManager)getSystemService(DOWNLOAD_SERVICE);
        prefs = getSharedPreferences("updates", MODE_PRIVATE);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(12,21,30));
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(12,21,30));
        frame.setFitsSystemWindows(true);
        frame.addView(web);
        setContentView(frame);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
                Uri u=req.getUrl();
                if(!"appassets.androidplatform.net".equals(u.getHost()))return null;
                String p=u.getPath();
                if(p==null || p.equals("/"))p="/index.html";
                if(!p.matches("/[a-zA-Z0-9_./-]+")||p.contains(".."))return missing();
                String ext=p.substring(p.lastIndexOf('.')+1);
                String type;
                switch(ext){
                    case "js":case "mjs":type="application/javascript";break;
                    case "html":type="text/html";break;
                    case "css":type="text/css";break;
                    case "png":type="image/png";break;
                    case "svg":type="image/svg+xml";break;
                    case "wasm":type="application/wasm";break;
                    case "webmanifest":case "json":type="application/json";break;
                    default:type="application/octet-stream";
                }
                try{
                    InputStream in=getAssets().open(p.substring(1));
                    return new WebResourceResponse(type, type.startsWith("text/")||type.endsWith("javascript")?"UTF-8":null,in);
                }catch(IOException e){return missing();}
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
                Uri u=req.getUrl();
                if(!req.isForMainFrame())return true;
                if("laity".equals(u.getScheme()) && "update".equals(u.getHost())){
                    String version=u.getLastPathSegment();
                    if(version!=null && version.matches("[0-9]+\\.[0-9]+\\.[0-9]+"))update(version);
                    return true;
                }
                if("https".equals(u.getScheme()) && "github.com".equals(u.getHost())){
                    try{startActivity(new Intent(Intent.ACTION_VIEW,u));}
                    catch(Exception e){message("请先安装可打开 GitHub 的浏览器");}
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(picker!=null)picker.onReceiveValue(null);
                picker=cb;
                try{
                    Intent choose=new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    choose.addCategory(Intent.CATEGORY_OPENABLE);
                    choose.setType("video/*");
                    startActivityForResult(choose,101);
                }catch(Exception e){picker.onReceiveValue(null);picker=null;message("无法打开系统文件选择器");}
                return true;
            }
        });
        web.loadUrl(ORIGIN+"/index.html");
    }
    private WebResourceResponse missing(){
        return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
    }
    private void message(String text){Toast.makeText(this,text,Toast.LENGTH_LONG).show();}
    @Override protected void onActivityResult(int code,int status,Intent data){
        super.onActivityResult(code,status,data);
        if(code==101 && picker!=null){
            Uri uri=(status==RESULT_OK && data!=null)?data.getData():null;
            picker.onReceiveValue(uri!=null && "content".equals(uri.getScheme())?new Uri[]{uri}:null);
            picker=null;
        }
    }
    private void update(String version){
        try{
            if(prefs.getLong("download",-1)>0){checkDownload.run();return;}
            String name="Laity-Review-"+version+".apk";
            DownloadManager.Request req=new DownloadManager.Request(Uri.parse(RELEASE+version+"/"+name));
            req.setMimeType(APK).setTitle("中羽在线复盘 v"+version);
            req.setDestinationInExternalFilesDir(this,Environment.DIRECTORY_DOWNLOADS,System.currentTimeMillis()+"-"+name);
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            long id=downloads.enqueue(req);
            prefs.edit().putLong("download",id).apply();
            message("正在下载更新，完成后请确认安装");
            checkDownload.run();
        }catch(Exception e){message("系统下载失败，请检查网络或下载管理器");}
    }
    private final Runnable checkDownload=new Runnable(){
        @Override public void run(){
            handler.removeCallbacks(this);
            long id=prefs.getLong("download",-1);
            if(id<0||!resumed)return;
            try(Cursor c=downloads.query(new DownloadManager.Query().setFilterById(id))){
                if(c==null||!c.moveToFirst())throw new IOException();
                int state=c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                if(state==DownloadManager.STATUS_FAILED)throw new IOException();
                if(state!=DownloadManager.STATUS_SUCCESSFUL){handler.postDelayed(this,1800);return;}
                Uri file=downloads.getUriForDownloadedFile(id);
                if(file==null)throw new IOException();
                if(!getPackageManager().canRequestPackageInstalls()){
                    if(prefs.getBoolean("asked",false)){message("安装已取消");clear();return;}
                    prefs.edit().putBoolean("asked",true).apply();
                    startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+getPackageName())));
                    return;
                }
                // Android verifies the APK signer against the already installed package.
                Intent install=new Intent(Intent.ACTION_VIEW).setDataAndType(file,APK)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(install);
                clear();
            }catch(Exception e){clear();message("更新未完成，请重试或从发布页下载安装");}
        }
        private void clear(){prefs.edit().clear().apply();}
    };
    @Override public void onResume(){super.onResume();resumed=true;web.onResume();checkDownload.run();}
    @Override public void onPause(){resumed=false;handler.removeCallbacks(checkDownload);web.onPause();super.onPause();}
    @Override public void onBackPressed(){
        web.evaluateJavascript("(()=>{const b=document.querySelector('dialog[open] [data-do=close]')||document.querySelector('main header [data-do=home],main header [data-do=guide],main [data-do=cancel]');if(b)b.click();return !!b})()",new ValueCallback<String>(){
            @Override public void onReceiveValue(String value){if("false".equals(value))moveTaskToBack(true);}
        });
    }
    @Override protected void onDestroy(){handler.removeCallbacksAndMessages(null);web.destroy();super.onDestroy();}
}
