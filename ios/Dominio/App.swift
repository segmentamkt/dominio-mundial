import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ app: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        app.isIdleTimerDisabled = true
        let w = UIWindow(frame: UIScreen.main.bounds)
        w.rootViewController = GameController(); w.makeKeyAndVisible(); window = w
        return true
    }
}

final class GameController: UIViewController, WKScriptMessageHandler {
    private let bt = Bluetooth()
    private var web: WKWebView!
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
    override func loadView() {
        let cfg = WKWebViewConfiguration()
        cfg.userContentController.add(self, name: "bt")
        web = WKWebView(frame: .zero, configuration: cfg)
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 16/255, green: 38/255, blue: 46/255, alpha: 1)
        web.scrollView.isScrollEnabled = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        view = web
    }
    override func viewDidLoad() {
        super.viewDidLoad()
        bt.emit = { [weak self] e in
            guard let d = try? JSONSerialization.data(withJSONObject: e) else { return }
            self?.web.evaluateJavaScript("Net.emit(" + String(decoding: d, as: UTF8.self) + ")")
        }
        let www = Bundle.main.bundleURL.appendingPathComponent("www")
        web.loadFileURL(www.appendingPathComponent("index.html"), allowingReadAccessTo: www)
    }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let s = m.body as? String, let o = try? JSONSerialization.jsonObject(with: Data(s.utf8)) as? [String: Any] else { return }
        bt.command(o)
    }
}
