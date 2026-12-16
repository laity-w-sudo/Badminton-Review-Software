import SwiftUI
import WebKit

@main
struct LaityApp: App {
    var body: some Scene {
        WindowGroup {
            ReviewBrowser()
                .background(Color(red: 0.047, green: 0.082, blue: 0.118))
                .preferredColorScheme(.dark)
        }
    }
}

private let site = URL(string: "https://laity-w-sudo.github.io/Badminton-Review-Software/")!
struct ReviewBrowser: UIViewRepresentable {
    func makeCoordinator() -> Delegate { Delegate() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.isOpaque = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.load(URLRequest(url: site))
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}

    final class Delegate: NSObject, WKNavigationDelegate {
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = action.request.url else { decisionHandler(.cancel); return }
            if url.scheme == "https", url.host == site.host, url.path.hasPrefix(site.path) {
                decisionHandler(.allow)
            } else if url.scheme == "https", url.host == "github.com" {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
            } else if url.scheme == "blob" || url.scheme == "about" {
                decisionHandler(.allow)
            } else { decisionHandler(.cancel) }
        }
        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                     withError error: Error) {
            guard (error as NSError).code != NSURLErrorCancelled else { return }
            let html = """
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <body style="background:#0c151e;color:white;font:18px system-ui;padding:3rem 1rem">
            <h3>中羽在线复盘</h3><p>请联网后再打开复盘。</p>
            <a style="color:#c4fa52" href="\(site.absoluteString)">重新连接</a></body>
            """
            webView.loadHTMLString(html, baseURL: site)
        }
    }
}
