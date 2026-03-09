package com.demo.livekit.service;

import com.demo.livekit.config.LiveKitConfig;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.HashMap;
import java.util.Map;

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

        Map<String, Object> claims = new HashMap<>();
        claims.put("video", videoGrant);
        claims.put("iss", config.getApiKey());
        claims.put("sub", identity);

        return Jwts.builder()
                .setClaims(claims)
                .setExpiration(new Date(System.currentTimeMillis() + 3600000))
                .signWith(SignatureAlgorithm.HS256, config.getApiSecret().getBytes())
                .compact();
    }
}