
package com.studypartner.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.studypartner.entity.Note;

public interface NoteRepository extends JpaRepository<Note, Long> {

    List<Note> findAllByUser_IdAndSubject_IdOrderByUpdatedAtDesc(
            Long userId,
            Long subjectId
    );

    Optional<Note> findByIdAndUser_Id(Long id, Long userId);

    List<Note> findAllByUser_IdOrderByUpdatedAtDesc(Long userId);

    List<Note> findByUser_IdAndTitleContainingIgnoreCaseOrUser_IdAndContentContainingIgnoreCase(
            Long userId,
            String title,
            Long secondUserId,
            String content
    );
}

