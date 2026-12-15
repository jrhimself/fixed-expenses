# Getting started — Fixed expenses

## What is it?

Fixed expenses keeps track of what leaves your account by itself every month: mortgage or rent, insurance,
subscriptions, energy. You enter your fixed expenses once and then read in your bank statement as a CSV file. The app
finds the debit for each fixed expense and shows what has been debited, what is still to come and what needs your
attention.

Want to look around with made-up data first? Start `npm run demo` (see the README).

---

## The first time

On first start the app makes twelve periods for this year, with the 25th as salary day. A **period** runs from salary
day to the day before the next one, for example 25 January up to and including 24 February.

Choose another salary day in **Settings → Salary day**. It holds for periods you make after that; existing periods do
not change.

---

## Three screens

| Screen | What you do there |
|---|---|
| **Period** | The fixed expenses of one period: what has been debited, what is still to come |
| **Insight** | The year in bars, where the money goes and which amounts changed |
| **Settings** | Salary day, periods, all fixed expenses, language |

On a phone you switch with the menu at the bottom, on a computer with the rail on the left. The orange **plus** reads a
statement or makes a fixed expense. The **magnifying glass** (or `/` or `Ctrl+K`) searches everything: fixed expenses,
periods, commands and lines from your statements.

---

## Step 1 — Enter your fixed expenses

Tap the **plus → New fixed expense**.

| Field | Explanation |
|---|---|
| **Name** | For example *Mortgage* or *Netflix* |
| **Amount per period** | What you expect to be debited |
| **The amount varies** | Switch on for a bill that differs every month; another amount then needs no attention |
| **Day of the month** | When the debit usually comes |
| **Category** | Pick one or make a new one |
| **Counter account (IBAN)** | The account that collects: the surest way to recognise it |
| **Or the description contains** | A piece of text from the bank's description, for when the counter account changes |
| **Report another amount only from** | How many euros the amount may differ before the app asks about it |

A new fixed expense starts in the period in which you make it. Earlier periods stay as they were.

### How the app recognises a debit

In this order: the **description**, then the **counter account**, then the **name** of the fixed expense in the
description, and last the **amount** around the expected day. The last two only apply to a fixed expense without a
counter account and without a description.

---

## Step 2 — Read in a statement

1. Download your transactions from your bank as **CSV** (ING, ABN AMRO, Rabobank and Sparkasse are recognised).
2. Drop the file on the window, or tap the **plus → Read a bank statement**.
3. You first see what is in the file. Tap **Read the statement**.

Lines that are already there are skipped: reading the same file twice does no harm. After that you see what was
recognised and what still needs a decision.

---

## The Period screen

- **The ring**: each piece is a fixed expense. Light has been debited, dark is still to come, orange needs attention.
  Drag along the ring to point at a fixed expense.
- **The year strip** above it: tap a month, or drag across it, to go to another period. Swiping across the header or
  the arrow keys ← → do the same.
- **To go, debited, expected**: tap one of the three to put that figure in the ring.

The list is divided into groups:

| Group | Meaning |
|---|---|
| **Needs attention** | The bank took another amount, or a debit did not come |
| **Waiting for a statement** | The day has passed, but your last statement does not reach that far yet |
| **Still to come** | The day is still ahead |
| **Debited** | Found in your statement, or checked off by you |
| **Other** | Everything else that left your account, added up per shop or payee |
| **Skipped** | Does not count this period |
| **Switched off** | Does not belong to this period |

### What you do with a row

| Action | Result |
|---|---|
| **Tap** | Everything about this fixed expense: the debit, its course over the year and the actions |
| **Swipe right** | Check off as debited; with another amount: keep that amount from now on |
| **Swipe left** | More choices: find the transaction, skip, only this time, unlink |

With the keyboard: `↑` `↓` picks a row, `space` checks off, `enter` opens the details, `N` makes a fixed expense and
`I` reads a statement.

Nearly everything can be taken back: after an action **Undo** stays at the bottom for a few seconds.

### Other

Under **Other** is every debit that does not belong to a fixed expense, the largest amount first. Tap a row for the
separate payments, or to make it a fixed expense.

Does money go to a savings account or savings pot of your own? Tap that row and choose **Does not count**. Once is
enough: it holds for everything to that counter account, in every period.

### Another amount

When the bank took more or less than expected, you choose:

- **(amount) from now on**: holds from this period on; earlier periods keep the old amount.
- **Only this time**: the expected amount stays as it was.

### A debit the app did not find

Open the fixed expense and choose **Find the transaction**. The best guess is at the top. Leave **Remember this for
next time** switched on: the counter account is then added to the fixed expense and from now on it goes by itself.

### A direct debit that is not a fixed expense yet

A debit that also occurred in an earlier period is offered as a fixed expense. Choose **Make fixed expense**, or drag
the card onto an existing fixed expense to link it to that one.

---

## A new year

In **Settings → Periods of (year)** you make the twelve periods of next year. Your fixed expenses go along as they stand
at the end of this year. A fixed expense you added during this year is switched off in the new year at first: switch
it on in the group **Switched off**.

---

## Language

English, Dutch and German. Switch in **Settings → Language**; the choice is kept on this device.

---

## Tips

- **Start with the counter account.** It is the surest recognition.
- **Use the description** for an expense whose counter account changes.
- **Switch on "The amount varies"** for bills that differ every month.
- **Read in regularly.** A missed or unexpected debit then stands out at once.
