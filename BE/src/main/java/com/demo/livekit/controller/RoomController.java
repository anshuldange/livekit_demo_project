package com.demo.livekit.controller;

import com.demo.livekit.dto.*;
import com.demo.livekit.model.Room;
import com.demo.livekit.service.RoomService;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/rooms")
@AllArgsConstructor
@CrossOrigin(origins = "*")
public class RoomController {

    private RoomService roomService;

    @PostMapping("/create")
    public ResponseEntity<Room> createRoom(@RequestBody CreateRoomRequest request) {
        return new ResponseEntity<>(roomService.createRoom(request), HttpStatus.OK);
    }


    @PostMapping("/join")
    public ResponseEntity<JoinRoomResponse> joinRoom(@RequestBody JoinRoomRequest request){
        return new ResponseEntity<>(roomService.joinRoom(request), HttpStatus.OK);
    }

    @PostMapping("/leave")
    public ResponseEntity<String> leaveRoom(@RequestBody LeaveRoomRequest request){
        roomService.leaveRoom(request);
        return new ResponseEntity<>("Left room successfully", HttpStatus.OK);
    }

    @GetMapping("/{roomId}/participants")
    public ResponseEntity<List<ParticipantResponse>> getParticipants(@PathVariable String roomId) {
        return new ResponseEntity<>(roomService.getParticipants(roomId), HttpStatus.OK);
    }
}