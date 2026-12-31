# Decisions of bookings

## The hours are judged by the start and the end

- **Decision:** the local date and time of `startsAt` and of `endsAt` are compared with the hours; what the clocks show in between is not looked at.
- **Reason:** the spec names both as local times on one date. Only a change of the clocks could make a difference.
- **Rejected:** checking every minute of the booking.

## Midnight is the first moment after the day

- **Decision:** with closing at `24:00`, an end on a later date is accepted when the minute before it is still on the date of the start.
- **Reason:** where summer time starts at midnight, no clock shows 00:00 and the day ends at 01:00 of the next date.
- **Rejected:** asking for an end at 00:00 of the next date.

## Any whole number is a room id

- **Decision:** `roomId` is a JSON integer; one that no room has, also 0 or below, gives 404. Anything else gives 400.
- **Reason:** "an unknown room" is 404, and such a number names no room.
- **Rejected:** 400 for numbers below 1.

## The end is before the year 10000

- **Decision:** a time whose year in UTC has no four digits gives 400.
- **Reason:** the answer could not have it in the form of the contract, and it would not sort as a time. Announcements do the same.
- **Rejected:** storing times as numbers.

## The insert itself refuses a taken time

- **Decision:** a booking is written by one `INSERT ... SELECT ... WHERE NOT EXISTS`; when no row comes back, the time is taken. Whatever later frees a time has to be left out by that `NOT EXISTS`.
- **Reason:** SQLite runs one writing statement at a time, so nothing can be booked between the look and the write, and no migration is needed.
- **Rejected:** a trigger on the table, which would also need its error told apart from others; a check in TypeScript before the write, which the quality policy rules out.

## A cancelled booking is deleted

- **Decision:** `DELETE /bookings/:id` removes the row.
- **Reason:** nothing shows a cancelled booking, it answers like an unknown id, and `AUTOINCREMENT` keeps its id from being given again. The `NOT EXISTS` of the insert needs no change.
- **Rejected:** a `cancelled_at` column, which every query of the table would have to leave out.
