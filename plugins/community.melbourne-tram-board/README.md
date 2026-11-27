# Melbourne Tram Board

See the next three trams from one Melbourne stop. Each row shows the public route number and minutes to departure. A green tile means PTV supplied a live estimate; a white tile marks a scheduled time. Compact boards give all three rows to departures.

1. Enter your existing PTV developer ID and API key, or get them from the [Victoria timetable API registration page](https://www.vic.gov.au/public-transport-timetable-api). Add the key to the separate secret field.
2. Find the stop using the API's signed `/v3/search/{name}?route_types=1` request. Use the result's `stop_id` for your side of the street. The `stop_id` is different from the tram stop number printed on the sign.
3. Set a short name for the card. To narrow it down, enter a public route number (for example `19`) or a PTV direction ID. Direction IDs are in the departures response or the signed `/v3/directions/route/{route_id}` endpoint.

The plugin fetches departures once a minute. The API key stays in Rattleboard's credential store; the script asks Rattleboard to sign the request.

Source: Licensed from Public Transport Victoria under a Creative Commons Attribution 4.0 International Licence. [PTV Timetable API documentation](https://timetableapi.ptv.vic.gov.au/swagger/ui/index).
