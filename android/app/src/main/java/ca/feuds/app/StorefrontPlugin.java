package ca.feuds.app;

import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.GetBillingConfigParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Tells the web code which Google Play country the player's account belongs
 * to. Store payment rules are decided by that country (not by where the
 * player is), and the app only shows the "top up on feuds.ca" button where
 * linking out to a web payment is allowed. Feud sells nothing through Play
 * Billing; the library is only used to read this country.
 */
@CapacitorPlugin(name = "Storefront")
public class StorefrontPlugin extends Plugin {

    @PluginMethod
    public void getCountryCode(PluginCall call) {
        final AtomicBoolean done = new AtomicBoolean(false);
        final BillingClient client = BillingClient.newBuilder(getContext())
            .setListener((result, purchases) -> {})
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .build();

        client.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult setup) {
                if (setup.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    finish(call, client, done, "");
                    return;
                }
                client.getBillingConfigAsync(GetBillingConfigParams.newBuilder().build(), (result, config) -> {
                    boolean ok = result.getResponseCode() == BillingClient.BillingResponseCode.OK && config != null;
                    finish(call, client, done, ok ? config.getCountryCode() : "");
                });
            }

            @Override
            public void onBillingServiceDisconnected() {
                finish(call, client, done, "");
            }
        });
    }

    private static void finish(PluginCall call, BillingClient client, AtomicBoolean done, String countryCode) {
        if (!done.compareAndSet(false, true)) return;
        JSObject out = new JSObject();
        out.put("countryCode", countryCode == null ? "" : countryCode);
        call.resolve(out);
        try {
            client.endConnection();
        } catch (Exception ignored) {
            // Already closed.
        }
    }
}
