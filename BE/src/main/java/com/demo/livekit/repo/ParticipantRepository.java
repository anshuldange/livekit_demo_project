package com.demo.livekit.repo;

import com.demo.livekit.model.Participant;
import com.demo.livekit.model.Room;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ParticipantRepository extends JpaRepository<Participant, String>  {

    Optional<Participant> findByRoomIdAndUserName(
            String roomId,
            String userName
    );

    List<Participant> findByRoomIdAndLeftAtIsNull(String roomId);

}
