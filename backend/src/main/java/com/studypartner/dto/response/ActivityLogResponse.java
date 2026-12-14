
package com.studypartner.dto.response;

import java.time.OffsetDateTime;

import com.studypartner.entity.ActivityLog;

public class ActivityLogResponse {

    private Long id;
    private String appName;
    private String windowTitle;
    private Long processId;
    private OffsetDateTime startedAt;
    private OffsetDateTime endedAt;
    private Long durationSeconds;

    public ActivityLogResponse(ActivityLog activity) {
        this.id = activity.getId();
        this.appName = activity.getAppName();
        this.windowTitle = activity.getWindowTitle();
        this.processId = activity.getProcessId();
        this.startedAt = activity.getStartedAt();
        this.endedAt = activity.getEndedAt();
        this.durationSeconds = activity.getDurationSeconds();
    }

    public Long getId() {
        return id;
    }

    public String getAppName() {
        return appName;
    }

    public String getWindowTitle() {
        return windowTitle;
    }

    public Long getProcessId() {
        return processId;
    }

    public OffsetDateTime getStartedAt() {
        return startedAt;
    }

    public OffsetDateTime getEndedAt() {
        return endedAt;
    }

    public Long getDurationSeconds() {
        return durationSeconds;
    }
}
