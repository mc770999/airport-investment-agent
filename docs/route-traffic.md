# Route traffic: the new table, and how it compares with the airport API

`npm run load:routes` fills `route_traffic` and refreshes the view `q1_expansion`. The app does not read them
yet. Question 1 still uses `airport_traffic`.

## The table

One row for each airport, destination, month, and passenger or cargo plane. The source is the US Department of
Transportation, T-100 Segment, All Carriers. The airports are the 11 in New England, and LAX, SNA, ANC and SFO.

The first plan called this table `route_months`. That name is already used in the database by an older version
of the app, with other columns.

## The comparison, December 2026

Every US airport and month from January 2022 to August 2026, in flights, passengers and seats.

| | Result |
|---|---|
| Airport months in both sources | 51,115 |
| Exactly equal | 51,109 |
| Different | 6, all in August 2026, the newest month |
| Largest difference in passengers | 0.42% (Newark). For our airports: 0.30% (Los Angeles) and 0.12% (Boston) |

**The reason is one airline.** Austrian Airlines flies to Vienna from exactly these six airports: Los Angeles,
Newark, New York JFK, Chicago O'Hare, Washington Dulles and Boston. Its flights, passengers and seats are equal
to all six differences. The route file has its August report, and the API does not have it yet.

**September 2026** is already in the route file, but not in the API. The loader leaves it out, because we
cannot compare it.

**West Palm Beach** has the code PBI in the file and DJT in the API. The totals are the same. It is not one of
our airports.

## Question 1 gives the same scores

| Airport | From `airport_traffic` | From `q1_expansion` |
|---|---|---|
| New Haven | 85 | 85 |
| Bangor | 70 | 70 |
| Boston | 64 (64.40) | 64 (64.42) |
| Portland | 61 | 61 |
| Providence | 51 | 51 |
| Hartford | 49 | 49 |
| Burlington | 40 | 40 |
| Worcester | 37 | 37 |
| Presque Isle | 26 | 26 |
| Manchester | 25 | 25 |
| Augusta | 1 | 1 |

Boston moves by 0.02 because of the 2,431 Austrian Airlines passengers.

## The allowed difference

Not decided yet. Until then the loader prints every difference and still saves. It already stops, and saves
nothing, when one source has an airport or a month that the other does not have.

**Suggestion**

| Months | Allowed difference for each airport and month | Why |
|---|---|---|
| All months except the newest | 0 | All of them are equal today, so any difference is a mistake or a changed source |
| The newest month | 1% of flights, passengers and seats | Airlines can report late. The largest difference today is 0.42% |

## Rules

- Sums come from the view. The score stays in `src/server/modules/airports`, because the user can choose the weights.
- The view leaves out cargo planes. At the 11 New England airports, cargo rows hold
  only 1 passenger and 2,138 seats in five years, all in 2023 and 2024. This changes no score.
- The loader replaces the whole table in one transaction, then refreshes the view. If anything fails, the old data stays.
- The New England airports come from the tables `airports` and `airport_gates`. The other four are in `scripts/lib/config.ts`.
