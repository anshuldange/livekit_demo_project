package com.demo.livekit.service;

import com.demo.livekit.config.LiveKitConfig;
import io.jsonwebtoken.Jwts;
import org.springframework.stereotype.Service;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import io.jsonwebtoken.security.Keys;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;


@Service
public class LiveKitService {

    private final LiveKitConfig config;

    public LiveKitService(LiveKitConfig config) {
        this.config = config;
    }

    public String generateToken(String room, String identity) {

        Map<String, Object> videoGrant = new HashMap<>();
        videoGrant.put("roomJoin", true);
        videoGrant.put("room", room);
        videoGrant.put("canPublish", true);
        videoGrant.put("canSubscribe", true);
        videoGrant.put("canPublishData", true);

        Map<String, Object> claims = new HashMap<>();
        claims.put("iss", config.getApiKey());
        claims.put("sub", identity);
        claims.put("name", identity);
        claims.put("video", videoGrant);

        SecretKey key = Keys.hmacShaKeyFor(
                config.getApiSecret().getBytes(StandardCharsets.UTF_8)
        );

        return Jwts.builder()
                .claims(claims)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 3600000))
                .signWith(key)
                .compact();
    }
}