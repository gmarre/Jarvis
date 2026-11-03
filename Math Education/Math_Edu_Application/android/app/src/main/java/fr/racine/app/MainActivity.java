package fr.racine.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Module local de l'application : impression des fiches (sprint C8).
        registerPlugin(ImpressionPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
