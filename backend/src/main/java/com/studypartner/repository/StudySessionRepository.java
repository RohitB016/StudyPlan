
package com.studypartner.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.studypartner.entity.SessionStatus;
import com.studypartner.entity.StudySession;

public interface StudySessionRepository
        extends JpaRepository<StudySession, Long> {

    boolean existsByUser_IdAndStatusIn(
            Long userId,
            List<SessionStatus> statuses
    );

    Optional<StudySession> findFirstByUser_IdAndStatusInOrderByStartedAtDesc(
            Long userId,
            List<SessionStatus> statuses
    );

    Optional<StudySession> findByIdAndUser_Id(
            Long id,
            Long userId
    );

    List<StudySession> findAllByUser_IdOrderByStartedAtDesc(
            Long userId
    );
}
