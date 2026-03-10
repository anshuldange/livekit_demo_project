package com.demo.livekit.service;

import com.demo.livekit.dto.*;
import com.demo.livekit.model.Participant;
import com.demo.livekit.model.Room;
import com.demo.livekit.repo.ParticipantRepository;
import com.demo.livekit.repo.RoomRepository;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.RequestBody;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@AllArgsConstructor
public class RoomService {

    private RoomRepository roomRepository;
    private ParticipantRepository participantRepository;
    private LiveKitService liveKitService;

    public Room createRoom(CreateRoomRequest request) {

        log.info("Creating room...");

        Room room = new Room();
        room.setId(UUID.randomUUID().toString());
        room.setRoomName(request.getRoomName());
        room.setCreatedBy(request.getCreatedBy());
        room.setIsPrivate(request.getIsPrivate());
        room.setPassword(request.getPassword());
        room.setCreatedAt(LocalDateTime.now());
        room.setStatus("ACTIVE");

        log.info("Room created...");
        return roomRepository.save(room);
    }


    public JoinRoomResponse joinRoom(@RequestBody JoinRoomRequest request){

        log.info("Joining room...");

        Room room = roomRepository.findById(request.getId())
                .orElseThrow(() -> new RuntimeException("Room not found"));

        if(room.getIsPrivate()){
            if(!room.getPassword().equals(request.getPassword())){
                throw new RuntimeException("Invalid password");
            }
        }

        Participant existingParticipant = participantRepository
                .findByRoomIdAndUserName(room.getId(), request.getUserName())
                .orElse(null);

        if(existingParticipant == null){

            Participant participant = new Participant();
            participant.setRoomId(room.getId());
            participant.setUserName(request.getUserName());
            participant.setJoinedAt(LocalDateTime.now());
            participantRepository.save(participant);

            String token = liveKitService.generateToken(
                    room.getRoomName(),
                    request.getUserName()
            );
            log.info("Joined room...");
            return new JoinRoomResponse(token, room.getRoomName());
        }

        if (existingParticipant.getLeftAt() != null){
            log.info("User already left room...");
            existingParticipant.setJoinedAt(LocalDateTime.now());
            existingParticipant.setLeftAt(null);
//            participantRepository.save(existingParticipant);

        }

        String token = liveKitService.generateToken(
                room.getRoomName(),
                request.getUserName()
        );
        log.info("Joined room...");

        return new JoinRoomResponse(token, room.getRoomName());
    }

    public void leaveRoom(LeaveRoomRequest leaveRoomRequest) {

        Participant participant = participantRepository
                .findByRoomIdAndUserName(leaveRoomRequest.getRoomId(), leaveRoomRequest.getUserName())
                .orElseThrow(() ->
                        new RuntimeException("Participant not found"));

        participant.setLeftAt(LocalDateTime.now());

        participantRepository.save(participant);
    }

    public List<ParticipantResponse> getParticipants(String roomId) {

        List<Participant> participants =
                participantRepository.findByRoomIdAndLeftAtIsNull(roomId);

        return participants.stream()
                .map(p -> new ParticipantResponse(
                        p.getUserName(),
                        p.getJoinedAt()))
                .toList();
    }
}
