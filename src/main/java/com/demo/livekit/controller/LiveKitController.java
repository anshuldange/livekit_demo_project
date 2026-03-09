package com.demo.livekit.controller;

import com.demo.livekit.model.TokenResponse;
import com.demo.livekit.service.LiveKitService;
import org.springframework.web.bind.annotation.*;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/api/livekit")
public class LiveKitController {

    private final LiveKitService liveKitService;

    public LiveKitController(LiveKitService liveKitService) {
        this.liveKitService = liveKitService;
    }

    @GetMapping("/token")
    public TokenResponse getToken(
            @RequestParam String room,
            @RequestParam String user
    ) {

        String token = liveKitService.generateToken(room, user);

        return new TokenResponse(token);
    }
}