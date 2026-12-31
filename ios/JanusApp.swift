import LocalAuthentication
import SwiftUI
import UIKit
import UserNotifications
import WebKit
import WidgetKit

/// Janus on the iPhone: the same app as the website, with a real lock screen panel and alarm behind it.
@main struct JanusApp: App {
    @Environment(\.scenePhase) private var phase
    init() { _ = Workout.shared }
    var body: some Scene {
        WindowGroup {
            Group {
                if ProcessInfo.processInfo.arguments.contains("-panel") { PanelCheck() } else if ProcessInfo.processInfo.arguments.contains("-widgets") { WidgetCheck() } else { Page().ignoresSafeArea() }
            }
            .onOpenURL { u in if let p = URLComponents(url: u, resolvingAgainstBaseURL: false)?.queryItems?.first?.value { Reminders.tapped(p) } }
            .onAppear { if ProcessInfo.processInfo.arguments.contains("-demo") { PanelCheck.start() } }
        }
        .onChange(of: phase) { _, p in if p == .active { Workout.shared.sync() } }
    }
}

struct Page: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> Browser { Browser() }
    func updateUIViewController(_ c: Browser, context: Context) {}
}

final class Browser: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKScriptMessageHandlerWithReply, WKDownloadDelegate {
    private let home = URL(string: "https://john-rapista.github.io/follow-through/")!
    private var web: WKWebView!
    private let firm = UIImpactFeedbackGenerator(style: .medium), light = UISelectionFeedbackGenerator()
    private let retry = UIButton(type: .system)
    private var saved: URL?
    /// only for checking the glass while building: opens Loaded with something colourful behind the bar
    private static let checking = ProcessInfo.processInfo.arguments.contains { $0.hasPrefix("-glass") }
    private static let striped = ProcessInfo.processInfo.arguments.contains("-glass")

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Navy")
        let c = WKWebViewConfiguration()
        c.limitsNavigationsToAppBoundDomains = true
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        c.userContentController.add(self, name: "janus")
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "janusFace")
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "janusRemind")
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "janusWidget")
        // lets the page use Apple's own glass for its floating bars. Not a public setting, so it is skipped if a future iOS drops it.
        if c.preferences.responds(to: NSSelectorFromString("_setUseSystemAppearance:")) { c.preferences.setValue(true, forKey: "useSystemAppearance") }
        web = WKWebView(frame: view.bounds, configuration: c)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self; web.uiDelegate = self
        web.isOpaque = false; web.backgroundColor = .clear; web.allowsLinkPreview = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.showsVerticalScrollIndicator = false
        view.addSubview(web)
        retry.setTitle("No connection. Tap to try again", for: .normal); retry.setTitleColor(.white, for: .normal)
        retry.titleLabel?.font = .systemFont(ofSize: 17, weight: .semibold); retry.isHidden = true
        retry.addAction(UIAction { [weak self] _ in self?.load() }, for: .touchUpInside)
        retry.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(retry)
        NSLayoutConstraint.activate([retry.centerXAnchor.constraint(equalTo: view.centerXAnchor), retry.centerYAnchor.constraint(equalTo: view.centerYAnchor), retry.heightAnchor.constraint(equalToConstant: 50)])
        Workout.shared.tellPage = { [weak self] js in self?.web.evaluateJavaScript(js) }
        Reminders.open = { [weak self] path in
            guard let self, let u = URL(string: path, relativeTo: self.home) else { return }
            self.web.load(URLRequest(url: u))
        }
        if let p = Reminders.waiting { Reminders.waiting = nil; Reminders.open?(p) } else { load() }
    }
    private func load() { retry.isHidden = true; web.load(URLRequest(url: Self.checking ? home.appendingPathComponent("loaded.html") : home)) }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.host == home.host, let d = m.body as? [String: Any] else { return }
        if let k = d["tap"] as? String { k == "done" ? firm.impactOccurred() : light.selectionChanged(); return }
        guard d.keys.contains("workout") else { return }
        Workout.shared.page(d)
    }

    /// Face ID for the app lock, where the page only hears yes or no, and reminders, which the phone keeps itself.
    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage, replyHandler reply: @escaping @MainActor @Sendable (Any?, String?) -> Void) {
        guard m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.host == home.host else { return reply(false, nil) }
        if m.name == "janusWidget" { return reply(Self.widgets(m.body as? [String: Any] ?? [:]), nil) }
        if m.name == "janusRemind" {
            let d = m.body as? [String: Any] ?? [:]
            Task { reply(await Reminders.answer(d), nil) }
            return
        }
        let x = LAContext(); x.localizedFallbackTitle = ""
        guard x.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil) else { return reply(false, nil) }
        guard m.body as? String == "ask" else { return reply(true, nil) }
        x.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: "Open Janus") { ok, _ in DispatchQueue.main.async { reply(ok, nil) } }
    }

    /// What the widgets show comes from the page, and circles ticked on a widget go back to it.
    private static func widgets(_ d: [String: Any]) -> Any {
        if let s = d["snap"] as? String {
            guard s != Box.store?.string(forKey: "snap") else { return true }
            Box.store?.set(s, forKey: "snap"); WidgetCenter.shared.reloadAllTimelines()
            NSLog("JANUS widgets: %@ %@", Box.shared ? "shared" : "not shared", String(s.count)); return true
        }
        if let k = d["ack"] as? [String: Any] {
            var p = Box.ticks; for (x, v) in k where p[x] == (v as? NSNumber)?.intValue { p[x] = nil }
            Box.ticks = p; return true
        }
        return Box.ticks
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
        if Self.checking { w.evaluateJavaScript((Self.striped ? "" : "0&&") + "document.body.insertAdjacentHTML('beforeend', Array.from({length: 60}, (_, i) => '<p style=\\'margin:0;padding:12px 20px;font:700 22px system-ui;color:#fff;background:hsl(' + i * 47 + ' 70% 45%)\\'>Bench press, row and squat ' + i + '</p>').join('')); scrollTo(0, 900); document.documentElement.className + ' ' + CSS.supports('-apple-visual-effect', '-apple-system-glass-material') + ' ' + window.FTV") { r, e in NSLog("JANUS glass: %@ %@", String(describing: r), String(describing: e)) } }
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

/// Reminders kept on the phone. The page works out what is due and hands over the next sixty.
@MainActor enum Reminders {
    static var open: ((String) -> Void)?
    static var waiting: String?
    static func tapped(_ path: String) { if let o = open { o(path) } else { waiting = path } }

    static func answer(_ d: [String: Any]) async -> Any {
        let c = UNUserNotificationCenter.current()
        if let ask = d["ask"] as? String {
            if ask == "on" { _ = try? await c.requestAuthorization(options: [.alert, .sound]) }
            switch await c.notificationSettings().authorizationStatus { case .notDetermined: return "default"; case .denied: return "denied"; default: return "granted" }
        }
        if d["test"] != nil { await add(c, "test", 10, "Reminders are working", "You will get the ones you chose on this iPhone.", "./"); return true }
        guard let list = d["list"] as? [[String: Any]] else { return false }
        let old = await c.pendingNotificationRequests().map(\.identifier).filter { $0.hasPrefix("r-") }
        c.removePendingNotificationRequests(withIdentifiers: old)
        for (i, x) in list.prefix(60).enumerated() {
            guard let at = (x["at"] as? NSNumber)?.doubleValue, let t = x["title"] as? String else { continue }
            let sec = at / 1000 - Date().timeIntervalSince1970
            if sec > 1 { await add(c, "r-\(i)", sec, t, x["body"] as? String ?? "", x["url"] as? String ?? "./") }
        }
        return true
    }
    private static func add(_ c: UNUserNotificationCenter, _ id: String, _ sec: Double, _ title: String, _ body: String, _ url: String) async {
        let n = UNMutableNotificationContent(); n.title = title; n.body = body; n.sound = .default; n.userInfo = ["url": url]
        try? await c.add(UNNotificationRequest(identifier: id, content: n, trigger: UNTimeIntervalNotificationTrigger(timeInterval: sec, repeats: false)))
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
