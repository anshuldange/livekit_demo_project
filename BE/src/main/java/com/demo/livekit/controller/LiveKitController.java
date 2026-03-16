package com.demo.livekit.controller;

import com.demo.livekit.dto.TokenResponse;
import com.demo.livekit.model.Room;
import com.demo.livekit.service.LiveKitService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@CrossOrigin(origins = "*")
@RestController
@AllArgsConstructor
@RequestMapping("/api/livekit")
public class LiveKitController {

    private final LiveKitService liveKitService;

    @GetMapping("/token")
    public ResponseEntity<TokenResponse> getToken(@RequestParam String room, @RequestParam String user) {
        String token = liveKitService.generateToken(room, user);
        return new ResponseEntity<>(new TokenResponse(token), HttpStatus.OK);
    }
}