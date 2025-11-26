package com.apod.controller;

import com.apod.model.Apod;
import com.apod.service.ApodService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/apod")
public class ApodController {

    private final ApodService apodService;

    public ApodController(ApodService apodService) {
        this.apodService = apodService;
    }

    /**
     * GET /api/apod?date=YYYY-MM-DD
     * If date is omitted, returns today's APOD.
     */
    @GetMapping
    public Apod getApod(@RequestParam(value = "date", required = false) String date) {
        return apodService.getApod(date);
    }

    /**
     * GET /api/apod/recent?count=10
     * Returns latest `count` APOD entries.
     */
    @GetMapping("/recent")
    public List<Apod> getRecent(@RequestParam(value = "count", defaultValue = "10") int count) {
        return apodService.getRecent(count);
    }
}
