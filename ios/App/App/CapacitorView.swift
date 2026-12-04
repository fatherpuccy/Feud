import SwiftUI
import Capacitor
import StoreKit

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        FeudBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

// Registers Feud's own native plugins (kept in this file so the Xcode project
// file needs no edits).
class FeudBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(StorefrontPlugin())
    }
}

// Tells the web code which App Store country the player's account belongs to.
// Store payment rules follow that country (not where the player is), and the
// app only shows the "top up on feuds.ca" button where linking out to a web
// payment is allowed. Returns an ISO 3166-1 alpha-3 code such as "USA".
@objc(StorefrontPlugin)
public class StorefrontPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StorefrontPlugin"
    public let jsName = "Storefront"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getCountryCode", returnType: CAPPluginReturnPromise)
    ]

    @objc func getCountryCode(_ call: CAPPluginCall) {
        Task {
            let code = await StoreKit.Storefront.current?.countryCode ?? ""
            call.resolve(["countryCode": code])
        }
    }
}
