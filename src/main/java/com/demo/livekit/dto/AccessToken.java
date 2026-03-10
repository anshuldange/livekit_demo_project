package com.demo.livekit.dto;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.RequiredArgsConstructor;

import java.util.Date;
import java.util.HashMap;
import java.util.Map;

@Data
@RequiredArgsConstructor
public class AccessToken {

    private String apiKey;
    private String apiSecret;
    private String identity;
    private String name;

    private Map<String, Object> grants = new HashMap<>();

    public AccessToken(String apiKey, String apiSecret) {
        this.apiKey=apiKey;
        this.apiSecret=apiSecret;
    }

    public void addGrant(String roomName) {

        Map<String, Object> videoGrant = new HashMap<>();
        videoGrant.put("room", roomName);
        videoGrant.put("roomJoin", true);

        grants.put("video", videoGrant);
    }

    public String toJwt() {

        Map<String, Object> claims = new HashMap<>();
        claims.put("name", name);
        claims.put("video", grants.get("video"));

        return Jwts.builder()
                .setIssuer(apiKey)
                .setSubject(identity)
                .addClaims(claims)
                .setExpiration(new Date(System.currentTimeMillis() + 3600000))
                .signWith(SignatureAlgorithm.HS256, apiSecret)
                .compact();
    }
}
