
package com.studypartner.service.impl;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.studypartner.dto.request.ActivityLogRequest;
import com.studypartner.entity.ActivityDevice;
import com.studypartner.entity.ActivityLog;
import com.studypartner.entity.User;
import com.studypartner.repository.ActivityLogRepository;
import com.studypartner.repository.UserRepository;
import com.studypartner.service.ActivityLogService;

@Service
public class ActivityLogServiceImpl implements ActivityLogService {

    private final ActivityLogRepository activityLogRepository;
    private final UserRepository userRepository;

    public ActivityLogServiceImpl(
            ActivityLogRepository activityLogRepository,
            UserRepository userRepository) {

        this.activityLogRepository = activityLogRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public ActivityLog saveActivity(
            String email,
            ActivityLogRequest request) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        validateActivity(request);

        ActivityLog activityLog = createActivity(user, request);

        return activityLogRepository.save(activityLog);
    }

    @Override
    @Transactional
    public ActivityLog saveDeviceActivity(
            ActivityDevice device,
            ActivityLogRequest request) {

        if (device == null || device.getUser() == null) {
            throw new IllegalArgumentException(
                    "Authenticated device is required");
        }

        if (request.getSourceRecordId() == null) {
            throw new IllegalArgumentException(
                    "Source record ID is required for device uploads");
        }

        validateActivity(request);

        Long deviceId = device.getId();
        Long sourceRecordId = request.getSourceRecordId();

        return activityLogRepository
                .findByDevice_IdAndSourceRecordId(
                        deviceId,
                        sourceRecordId
                )
                .orElseGet(() -> {
                    ActivityLog activityLog =
                            createActivity(device.getUser(), request);

                    activityLog.setDevice(device);
                    activityLog.setSourceRecordId(sourceRecordId);

                    return activityLogRepository.save(activityLog);
                });
    }

    @Override
    @Transactional(readOnly = true)
    public List<ActivityLog> getActivities(String email) {

        return activityLogRepository
                .findByUser_EmailOrderByStartedAtDesc(email);
    }

    private void validateActivity(ActivityLogRequest request) {

        OffsetDateTime startedAt = request.getStartedAt();
        OffsetDateTime endedAt = request.getEndedAt();

        if (startedAt == null || endedAt == null) {
            throw new IllegalArgumentException(
                    "Activity timestamps are required");
        }

        if (!endedAt.isAfter(startedAt)) {
            throw new IllegalArgumentException(
                    "End time must be after start time");
        }

        if (request.getDurationSeconds() == null
                || request.getDurationSeconds() <= 0) {
            throw new IllegalArgumentException(
                    "Activity duration must be positive");
        }

        long elapsedSeconds = Duration.between(
                startedAt,
                endedAt
        ).getSeconds();

        if (request.getDurationSeconds() > elapsedSeconds + 1) {
            throw new IllegalArgumentException(
                    "Activity duration exceeds the recorded time interval");
        }
    }

    private ActivityLog createActivity(
            User user,
            ActivityLogRequest request) {

        ActivityLog activityLog = new ActivityLog();

        activityLog.setUser(user);
        activityLog.setAppName(request.getAppName().trim());
        activityLog.setWindowTitle(request.getWindowTitle().trim());
        activityLog.setProcessId(request.getProcessId());
        activityLog.setStartedAt(request.getStartedAt());
        activityLog.setEndedAt(request.getEndedAt());
        activityLog.setDurationSeconds(request.getDurationSeconds());

        return activityLog;
    }
}

