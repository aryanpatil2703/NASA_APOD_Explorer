package com.apod.service;
import com.apod.model.Apod;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.LocalDate;
import java.util.*;

@Service
public class ApodService {

    private final RestClient restClient;

    @Value("${nasa.api.key:DEMO_KEY}")
    private String nasaApiKey;

    public ApodService(RestClient restClient) {
        this.restClient = restClient;
    }
    /**
     * Get APOD for a specific date or today if date is null/blank.
     * Cached per date (or "today" key).
     */
    @Cacheable(value = "apodByDate", key = "#date != null && !#date.isBlank() ? #date : 'today'")
    public Apod getApod(String date) {
        String url = "https://api.nasa.gov/planetary/apod?api_key=" + nasaApiKey;
        if (date != null && !date.isBlank()) {
            url += "&date=" + date;
        }

        try {
            // Single upstream call returning a mapped Apod instance.
            return restClient.get()
                    .uri(url)
                    .retrieve()
                    .body(Apod.class);
        } catch (RestClientException ex) {
            throw ex;
        }
    }

    /**
     * Get most recent N APOD entries (newest first).
     * Cached per count.
     */
    @Cacheable(value = "apodRecent", key = "#count")
    public List<Apod> getRecent(int count) {
        if (count <= 0) {
            return Collections.emptyList();
        }

        LocalDate end = LocalDate.now();
        LocalDate start = end.minusDays(count - 1);

        String url = String.format(
                "https://api.nasa.gov/planetary/apod?api_key=%s&start_date=%s&end_date=%s",
                nasaApiKey, start, end);

        try {
            Apod[] arr = restClient.get()
                    .uri(url)
                    .retrieve()
                    .body(Apod[].class);

            if (arr == null || arr.length == 0) {
                return Collections.emptyList();
            }

            List<Apod> list = new ArrayList<>(Arrays.asList(arr));
            // NASA returns oldest -> newest; we want newest first
            Collections.reverse(list);
            return list;
        } catch (RestClientException ex) {
            throw ex;
        }
    }
}
