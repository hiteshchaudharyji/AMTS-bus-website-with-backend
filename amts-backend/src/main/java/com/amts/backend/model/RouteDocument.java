package com.amts.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import java.util.List;

@Document(collection = "routes")
public class RouteDocument {

    @Id
    private String id;
    @Indexed
    private String code;
    private String from;
    private String to;
    private String title;
    @Indexed
    private String type;
    private String start;
    private String end;
    private String duration;
    private String firstBus;
    private String lastBus;
    private Integer headwayMinutes;
    private double distance;
    private int seats;
    private double fare;
    private String frequency;
    private LiveBus liveBus;
    private List<Station> stations;

    public RouteDocument() {}

    public RouteDocument(String id, String code, String from, String to, String title, String type, 
                         String start, String end, String duration, double distance, int seats, 
                         double fare, String frequency, List<Station> stations) {
        this.id = id;
        this.code = code;
        this.from = from;
        this.to = to;
        this.title = title;
        this.type = type;
        this.start = start;
        this.end = end;
        this.duration = duration;
        this.distance = distance;
        this.seats = seats;
        this.fare = fare;
        this.frequency = frequency;
        this.stations = stations;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getFrom() { return from; }
    public void setFrom(String from) { this.from = from; }

    public String getTo() { return to; }
    public void setTo(String to) { this.to = to; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getStart() { return start; }
    public void setStart(String start) { this.start = start; }

    public String getEnd() { return end; }
    public void setEnd(String end) { this.end = end; }

    public String getDuration() { return duration; }
    public void setDuration(String duration) { this.duration = duration; }

    public String getFirstBus() { return firstBus; }
    public void setFirstBus(String firstBus) { this.firstBus = firstBus; }

    public String getLastBus() { return lastBus; }
    public void setLastBus(String lastBus) { this.lastBus = lastBus; }

    public Integer getHeadwayMinutes() { return headwayMinutes; }
    public void setHeadwayMinutes(Integer headwayMinutes) { this.headwayMinutes = headwayMinutes; }

    public double getDistance() { return distance; }
    public void setDistance(double distance) { this.distance = distance; }

    public int getSeats() { return seats; }
    public void setSeats(int seats) { this.seats = seats; }

    public double getFare() { return fare; }
    public void setFare(double fare) { this.fare = fare; }

    public String getFrequency() { return frequency; }
    public void setFrequency(String frequency) { this.frequency = frequency; }

    public LiveBus getLiveBus() { return liveBus; }
    public void setLiveBus(LiveBus liveBus) { this.liveBus = liveBus; }

    public List<Station> getStations() { return stations; }
    public void setStations(List<Station> stations) { this.stations = stations; }

    public static class LiveBus {
        private String id;
        private String busNumber;
        private String driver;
        private double speed;
        private double lat;
        private double lng;
        private String nextStop;
        private String eta;

        public LiveBus() {}

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }

        public String getBusNumber() { return busNumber; }
        public void setBusNumber(String busNumber) { this.busNumber = busNumber; }

        public String getDriver() { return driver; }
        public void setDriver(String driver) { this.driver = driver; }

        public double getSpeed() { return speed; }
        public void setSpeed(double speed) { this.speed = speed; }

        public double getLat() { return lat; }
        public void setLat(double lat) { this.lat = lat; }

        public double getLng() { return lng; }
        public void setLng(double lng) { this.lng = lng; }

        public String getNextStop() { return nextStop; }
        public void setNextStop(String nextStop) { this.nextStop = nextStop; }

        public String getEta() { return eta; }
        public void setEta(String eta) { this.eta = eta; }
    }

    public static class Station {
        private String id;
        private String name;
        private String time;
        private String distance;
        private double lat;
        private double lng;
        private String platform;
        private double fareFromStart;

        public Station() {}

        public Station(String id, String name, String time, String distance, double lat, double lng, String platform, double fareFromStart) {
            this.id = id;
            this.name = name;
            this.time = time;
            this.distance = distance;
            this.lat = lat;
            this.lng = lng;
            this.platform = platform;
            this.fareFromStart = fareFromStart;
        }

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public String getTime() { return time; }
        public void setTime(String time) { this.time = time; }

        public String getDistance() { return distance; }
        public void setDistance(String distance) { this.distance = distance; }

        public double getLat() { return lat; }
        public void setLat(double lat) { this.lat = lat; }

        public double getLng() { return lng; }
        public void setLng(double lng) { this.lng = lng; }

        public String getPlatform() { return platform; }
        public void setPlatform(String platform) { this.platform = platform; }

        public double getFareFromStart() { return fareFromStart; }
        public void setFareFromStart(double fareFromStart) { this.fareFromStart = fareFromStart; }
    }
}
