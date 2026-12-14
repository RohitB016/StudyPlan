
package com.studypartner.repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.studypartner.entity.ActivityLog;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {

    @EntityGraph(attributePaths = {"subject"})
    List<ActivityLog> findByUser_EmailOrderByStartedAtDesc(String email);

    @EntityGraph(attributePaths = {"subject"})
    List<ActivityLog> findByUser_EmailAndStartedAtLessThanAndEndedAtGreaterThanOrderByStartedAtAsc(
            String email,
            OffsetDateTime end,
            OffsetDateTime start
    );

    List<ActivityLog> findByUser_EmailAndStartedAtBetweenOrderByStartedAtDesc(
            String email,
            OffsetDateTime start,
            OffsetDateTime end
    );

    Optional<ActivityLog> findByDevice_IdAndSourceRecordId(
            Long deviceId,
            Long sourceRecordId
    );

    @EntityGraph(attributePaths = {"subject"})
    Optional<ActivityLog> findByIdAndUser_Email(
            Long id,
            String email
    );
}
