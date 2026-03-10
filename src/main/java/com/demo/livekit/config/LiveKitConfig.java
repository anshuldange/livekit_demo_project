package com.demo.livekit.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@Data
@ConfigurationProperties(prefix = "livekit.api")
public class LiveKitConfig {

    private String apiKey;
    private String apiSecret;
    private String url;

}