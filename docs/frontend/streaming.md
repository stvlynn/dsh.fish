# Streaming display

Each plugin owns one in-memory conversation. The desktop column and mobile
sheet subscribe to the same thread. Switching layouts or reopening the panel
restores the draft, previous answers and follow-up `queryId`. Opening a
suggestion sends it once. While a turn is active a suggestion goes into the
composer for review.

## Transport lifetime

The active request owns its turn until completion, error or Stop. Stopping
keeps partial text and aborts the request. Leaving the plugin also aborts.
A late response cannot finish a newer turn. A failed request restores the
question only when the composer is empty. An unexpected end of stream keeps
the partial answer and reports the interruption.

The server forwards cancellation from the request or response body to the
Ada adapter. This wakes a pending socket read so that the subscription closes
and the concurrency lease can be released. The initial POST shares the total
time budget. Connection attempts have a shorter deadline, and a socket that
opens after cancellation is closed. Waiting for a token uses one timer,
cleared whenever a token, cancellation or deadline wakes the reader.

## Display and arrival

**Arrival** is the SSE reader. Deltas, file scans and cites update the
conversation as each frame is parsed. The transcript UI is loaded on first
open. Hidden panels have no subscribers. Completed turns retain their identity
so new tokens do not reparse earlier answers.

**Display** is `useDisplayClock` in `shared/lib`. New text enters one queue of
pending grapheme widths. An incoming delta leaves the current animation frame
scheduled. The frame advances a UTF-16 offset and displays the source prefix
ending at that grapheme boundary.

The rate is `clamp(pending / 0.25s, 20, 800)` graphemes per second. Each
animation frame adds `rate × elapsed` to the budget and emits its whole part,
up to 512 graphemes. Fractional budget carries between frames. The elapsed
time makes progress consistent across refresh rates.

Completion, interruption, reduced motion and backlogs over 4,096 graphemes
show the latest text immediately. Hiding the tab flushes a pending frame.
While hidden, one timer coalesces deltas for up to 50 ms without segmenting
text. Returning to the tab flushes that batch immediately.
