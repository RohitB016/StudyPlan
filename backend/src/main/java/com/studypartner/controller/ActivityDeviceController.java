
package com.studypartner.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import com.studypartner.dto.request.ActivityPairingRequest;
import com.studypartner.dto.request.ActivityPairingCodeRequest;
import com.studypartner.dto.response.ActivityPairingResponse;
import com.studypartner.dto.response.ActivityDeviceTokenResponse;
import com.studypartner.service.ActivityPairingService;

@RestController
@RequestMapping("/api/activity-devices")
public class ActivityDeviceController {

    private final ActivityPairingService pairingService;

    public ActivityDeviceController(
            ActivityPairingService pairingService) {
        this.pairingService = pairingService;
    }

    @PostMapping("/pairing-codes")
    public ResponseEntity<ActivityPairingResponse> generatePairingCode(
            Authentication authentication,
            @Valid @RequestBody ActivityPairingRequest request) {

        ActivityPairingResponse response =
                pairingService.generatePairingCode(
                        authentication.getName(),
                        request.getDeviceName()
                );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(response);
    }

    @PostMapping("/pair")
    public ResponseEntity<ActivityDeviceTokenResponse> pairDevice(
            @Valid @RequestBody ActivityPairingCodeRequest request) {

        String deviceToken =
                pairingService.redeemPairingCode(
                        request.getPairingCode()
                );

        ActivityDeviceTokenResponse response =
                new ActivityDeviceTokenResponse(
                        deviceToken,
                        "Device paired successfully"
                );

        return ResponseEntity.ok(response);
    }
}
