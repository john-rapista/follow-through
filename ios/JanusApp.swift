import SwiftUI
import UIKit
import WebKit

/// Janus on the iPhone: the same app as the website, with a real lock screen panel and alarm behind it.
@main struct JanusApp: App {
    @Environment(\.scenePhase) private var phase
    init() { _ = Workout.shared }
    var body: some Scene {
        WindowGroup {
            Group {
                if ProcessInfo.processInfo.arguments.contains("-panel") { PanelCheck() } else { Page().ignoresSafeArea() }
            }
            .onAppear { if ProcessInfo.processInfo.arguments.contains("-demo") { PanelCheck.start() } }
        }
        .onChange(of: phase) { _, p in if p == .active { Workout.shared.sync() } }
    }
}

struct Page: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> Browser { Browser() }
    func updateUIViewController(_ c: Browser, context: Context) {}
}

final class Browser: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKDownloadDelegate {
    private let home = URL(string: "https://john-rapista.github.io/follow-through/")!
    private var web: WKWebView!
    private let retry = UIButton(type: .system)
    private var saved: URL?

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Navy")
        let c = WKWebViewConfiguration()
        c.limitsNavigationsToAppBoundDomains = true
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        c.userContentController.add(self, name: "janus")
        web = WKWebView(frame: view.bounds, configuration: c)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self; web.uiDelegate = self
        web.isOpaque = false; web.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.showsVerticalScrollIndicator = false
        view.addSubview(web)
        retry.setTitle("No connection. Tap to try again", for: .normal); retry.setTitleColor(.white, for: .normal)
        retry.titleLabel?.font = .systemFont(ofSize: 17, weight: .semibold); retry.isHidden = true
        retry.addAction(UIAction { [weak self] _ in self?.load() }, for: .touchUpInside)
        retry.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(retry)
        NSLayoutConstraint.activate([retry.centerXAnchor.constraint(equalTo: view.centerXAnchor), retry.centerYAnchor.constraint(equalTo: view.centerYAnchor), retry.heightAnchor.constraint(equalToConstant: 50)])
        Workout.shared.tellPage = { [weak self] js in self?.web.evaluateJavaScript(js) }
        load()
    }
    private func load() { retry.isHidden = true; web.load(URLRequest(url: home)) }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.host == home.host, let d = m.body as? [String: Any] else { return }
        Workout.shared.page(d)
    }

    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction) async -> WKNavigationActionPolicy {
        if a.shouldPerformDownload { return .download }
        guard let u = a.request.url else { return .cancel }
        if u.host == home.host || u.scheme == "blob" || u.scheme == "about" { return .allow }
        await UIApplication.shared.open(u); return .cancel
    }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url { UIApplication.shared.open(u) }; return nil
    }
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
        NSLog("JANUS could not load: %@", e.localizedDescription)
        let c = (e as NSError).code; if c != NSURLErrorCancelled && c != 102 { retry.isHidden = false }
    }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { NSLog("JANUS page stopped, loading again"); w.reload() }
    func webView(_ w: WKWebView, didStartProvisionalNavigation n: WKNavigation!) { NSLog("JANUS start %@", w.url?.absoluteString ?? "") }
    func webView(_ w: WKWebView, didCommit n: WKNavigation!) { NSLog("JANUS commit") }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        NSLog("JANUS finish")
        w.evaluateJavaScript("[window.FTV, document.body ? document.body.innerText.slice(0, 80) : '', !!document.querySelector('#hello'), innerWidth + 'x' + innerHeight].join(' | ')") { r, e in NSLog("JANUS page: %@ %@", String(describing: r), String(describing: e)) }
    }
    func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { NSLog("JANUS failed %@", e.localizedDescription) }

    // saving a backup: the file goes to the usual share screen
    func webView(_ w: WKWebView, navigationAction a: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func webView(_ w: WKWebView, navigationResponse r: WKNavigationResponse, didBecome d: WKDownload) { d.delegate = self }
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename n: String) async -> URL? {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        saved = dir.appendingPathComponent(n); return saved
    }
    func downloadDidFinish(_ d: WKDownload) {
        guard let u = saved else { return }
        let s = UIActivityViewController(activityItems: [u], applicationActivities: nil); s.popoverPresentationController?.sourceView = view; present(s, animated: true)
    }

    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo) async { _ = await ask(m, cancel: false) }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo) async -> Bool { await ask(m, cancel: true) }
    private func ask(_ m: String, cancel: Bool) async -> Bool {
        await withCheckedContinuation { k in
            let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
            if cancel { a.addAction(.init(title: "Cancel", style: .cancel) { _ in k.resume(returning: false) }) }
            a.addAction(.init(title: "OK", style: .default) { _ in k.resume(returning: true) })
            present(a, animated: true)
        }
    }
}

/// Only for checking the panel's look while building.
struct PanelCheck: View {
    static var sample: [String: Any] { let t = Date().timeIntervalSince1970 * 1000; return ["workout": ["start": t - 754_000, "name": "Push day", "ex": "Bench Press (Barbell)", "set": "Set 2 of 3", "more": "40 kg × 8", "rest": ["end": t + 84_000, "total": 90]]] }
    @MainActor static func start() { Workout.shared.page(sample) }
    var body: some View {
        let n = Date()
        VStack(spacing: 24) {
            LockPanel(start: n.addingTimeInterval(-754), s: .init(name: "Push day", ex: "Bench Press (Barbell)", set: "Set 2 of 3", more: "40 kg × 8", restStart: n.addingTimeInterval(-6), restEnd: n.addingTimeInterval(84))).background(Color.navy, in: RoundedRectangle(cornerRadius: 24))
            LockPanel(start: n.addingTimeInterval(-754), s: .init(name: "Push day", ex: "Seated Cable Row - V Grip (Cable)", set: "Set 2 of 3", more: "40 kg × 8")).background(Color.navy, in: RoundedRectangle(cornerRadius: 24))
        }.padding(12).frame(maxWidth: .infinity, maxHeight: .infinity).background(.gray)
    }
}
