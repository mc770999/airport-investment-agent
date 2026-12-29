# Database

What we save, how the tables connect, and where the flight data comes from.

In the first two diagrams a fork at the end of a line means many, a bar means one and a circle means there may be none.

## Conversations

```mermaid
erDiagram
    users ||--o{ conversations : has
    conversations ||--o{ messages : has
    users ||--o{ voice_uses : has

    users {
        uuid id PK
        timestamptz created_at
        timestamptz last_seen_at
    }
    conversations {
        uuid id PK
        uuid user_id FK
        text title
        text visibility "private or shared"
        timestamptz created_at
        timestamptz updated_at
    }
    messages {
        uuid conversation_id PK, FK
        text id PK
        bigint position
        text role "user or assistant"
        json parts
        timestamptz created_at
    }
    voice_uses {
        date day PK
        text visitor PK "code of the network address"
        uuid user_id PK, FK
        integer uses
    }
```

There is no sign-in, so a user is one browser. Deleting a user deletes their conversations and voice uses, and deleting a conversation deletes its messages.

`voice_uses` counts how often the microphone was used with the site's own key in a day, and `visitor` is a code of the network address that changes every day. The limit counts per network address, because a new cookie would otherwise reset it.

## Airports and flights

```mermaid
erDiagram
    airports ||--o| airport_gates : has
    regions |o--o{ states : groups
    states |o--o{ airports : "is home to"
    countries ||--o{ airports : "is home to"
    airports ||..o{ airport_traffic : "same code"
    airports ||..o{ flight_routes : "same code"
    airports ||..o{ flight_delays : "same code"
    airports ||..o{ runways : "same code"

    regions {
        text name PK
    }
    states {
        text code PK
        text name
        text region FK "optional"
    }
    countries {
        text code PK
        text name
    }
    airports {
        integer id PK
        text code
        text name
        text city
        text state_code FK "optional"
        text country_code FK
        double latitude "optional"
        double longitude "optional"
        boolean closed
        timestamptz updated_at
    }
    airport_gates {
        integer airport_id PK, FK
        integer gates
        text source_url
    }
    airport_traffic {
        text airport_code PK
        date month PK
        integer passengers
        integer seats
    }
    flight_routes {
        text airport_code PK
        text destination_code PK
        date month PK
        boolean cargo PK
        integer miles
        boolean international
        integer flights
        integer passengers
        integer seats
    }
    flight_delays {
        text airport_code PK
        text destination_code PK
        date month PK
        integer departures
        integer late_departures
        integer cancelled
        integer gate_to_takeoff_minutes
        integer waiting_minutes
        integer arrivals
        integer air_traffic_delay_minutes
    }
    runways {
        text airport_code PK
        text name PK
        integer length_feet
        integer width_feet
        text source_url
    }
```

A solid line is a foreign key, checked by the database. A dotted line is matched by airport code and is not checked, because some codes belong to more than one airport in the list. `destination_code` is an airport code too.

## From source to answer

```mermaid
flowchart LR
    subgraph sources [Source]
        osm["OpenStreetMap<br/>gates"]
        api["BTS traffic API<br/>every Monday"]
        segment["BTS T-100 Segment<br/>flights by route"]
        onTime["BTS On-Time Performance<br/>delays of US flights"]
        faa["FAA<br/>runways"]
        list["BTS airport list<br/>with US Census regions"]
    end
    subgraph tables [Table]
        gates[airport_gates]
        traffic["airport_traffic<br/>no answer reads it"]
        routes[flight_routes]
        delays[flight_delays]
        runways[runways]
        airports["airports<br/>states, regions, countries"]
    end
    subgraph sums [Saved sum]
        annual[airport_annual_traffic]
        totals[route_annual_totals]
        monthly[route_monthly_passengers]
        congestion[airport_congestion]
    end
    subgraph questions [Question]
        q1["1. Terminal expansion"]
        q3["3. Long flights"]
        q4["4. Unmet demand"]
        q2["2. Congestion"]
        all["All four questions"]
    end

    osm --> gates
    api --> traffic
    segment --> routes
    onTime --> delays
    faa --> runways
    list --> airports

    gates --> q1
    routes --> annual
    annual --> q1
    routes --> totals
    routes --> monthly
    routes --> congestion
    delays --> congestion
    runways --> congestion
    totals --> q3
    monthly --> q4
    congestion --> q4
    congestion --> q2
    airports --> all

    classDef unused stroke-dasharray: 5 4
    class traffic unused
```

A saved sum is a materialized view: the adding up is done when the data is loaded, so answers are fast. The traffic API is loaded every Monday. When the routes are loaded, they are compared with this API. Nothing is saved if an airport month is in only one of the two, if an older month differs at all, or if the newest month differs by more than 1%. `airport_annual_traffic` and `route_monthly_passengers` leave out cargo planes. All sources that the answers use are loaded by hand. All four questions use only airports that have a gate count.
