
package com.studypartner.service;

import java.util.List;

import com.studypartner.dto.request.ActivityLogRequest;
import com.studypartner.entity.ActivityDevice;
import com.studypartner.entity.ActivityLog;

public interface ActivityLogService {

    ActivityLog saveActivity(
            String email,
            ActivityLogRequest request
    );

    ActivityLog saveDeviceActivity(
            ActivityDevice device,
            ActivityLogRequest request
    );

    List<ActivityLog> getActivities(String email);
}
