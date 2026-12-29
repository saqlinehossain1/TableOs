# TableOS user guide

A guest scans the QR code on the table, reads the menu on their own phone and orders. A waiter confirms the order, the kitchen cooks it, and the owner sees every number. Nobody installs an app. It all runs in the browser of the phone.

You only need the part about your own job.

- [Owner](#owner)
- [Manager](#manager)
- [Waiter](#waiter)
- [Kitchen](#kitchen)
- [Guest](#guest)
- [When something goes wrong](#when-something-goes-wrong)

The way of one order:

1. The guest scans the QR code and sends an order.
2. The waiter goes to the table, checks it and taps **Send to kitchen**.
3. The kitchen taps **Start cooking**, and later **Food is ready**.
4. The waiter brings the food and taps **Mark served**.
5. The guest asks to pay from the phone. The waiter takes the money and taps **Paid, close table**.

The restaurant, people and phone numbers in the pictures are samples.

## Owner

### Register the restaurant

![First step of the sign-up page](images/01-register-en.webp)

1. Open the sign-up page from the TableOS home page.
2. Fill in the name, code, phone and address. The **Restaurant code** is part of every QR code, so choose one that you will not need to change.
3. On the next step, fill in your name, email and password. You sign in with this email and password.
4. On the last step, say how many tables you have and choose a plan.
5. Tap **Send for approval**.

Your free 14-day trial starts when TableOS approves the restaurant. On the waiting page, **Check again** shows where it stands.

### The first day

Guests can order once these three are done.

1. [Write the menu](#menu)
2. [Add tables and print the QR codes](#tables-and-qr-codes)
3. [Add your staff and link their phones](#staff-and-their-phones)

Then scan one QR code with your own phone and place a test order.

### Overview

![Overview page](images/02-overview-en.webp)

This page opens when you sign in. It shows orders in progress, sales of the last 7 days, the most ordered dishes and the latest activity. Tap **Refresh** for new numbers.

The list on the left opens the other pages. On a phone the list is at the bottom, with the rest under **More**. Language, light or dark, and signing out are in the same place.

### Menu

![Menu page](images/03-menu-en.webp)

**Add a dish**

1. Tap **Categories** and make a category, such as Biryani.
2. Tap **Add dish**.
3. Fill in the name, price and category. A photo, description and sizes are optional.
4. Tap **Add dish** at the bottom.

![Form for a new dish](images/04-dish-form-en.webp)

For a size, write only the extra price. If a half plate is ৳420 and a full plate ৳660, the dish price is 420, the extra for Half is 0 and the extra for Full is 240.

**When a dish runs out**, tap **Mark sold out** next to it. Tap **Put back on menu** when you have it again.

A new price does not change past orders or sales. Deleting a category also deletes its dishes.

### Tables and QR codes

![Floor plan](images/05-floor-plan-en.webp)

1. Tap **Add table** and fill in the name and seats.
2. Drag the table to its place on the floor plan.
3. Tap **Change room** to add walls, a door or the cashier.

Tap a table to change its name, seats or shape, to reserve it or to turn it off.

![QR codes](images/06-qr-codes-en.webp)

**QR codes** shows the code of every table. Tap **Print QR codes** to print them all, and put each code on its own table.

> **Careful:** **Make a new QR code** stops the printed code of that table. A new restaurant code stops the codes of all tables.

A table with orders or reviews cannot be deleted. Choose **Turn off instead**, and your past sales stay. Only the owner can delete a table.

### Staff and their phones

![Staff page](images/07-staff-en.webp)

**Add a person**

1. Tap **Add person**.
2. Write the name, choose the job (waiter, kitchen or manager) and set a 4-digit PIN.
3. Save, and tell the person their PIN. Everyone has a different one.

**Link their phone**

![QR code that links a phone](images/08-link-phone-en.webp)

1. Tap **Phone** next to the name. A QR code appears.
2. The person scans it with the camera of their own phone.
3. They tap **Link this phone**.

The code works once, for 15 minutes. From then on the PIN is enough on that phone. Only the PIN of that person works there.

**A tablet in the kitchen or at the counter** can be shared. Link it with **Tablets** under **Shared tablets**. Every waiter and kitchen worker can sign in there with their own PIN. A manager's PIN does not work on a shared tablet.

| When | Do this |
|---|---|
| Someone forgot their PIN | Tap the eye to see it, or **Edit** to set a new one |
| A phone is lost | Tap **Phone**, then **Remove**. It signs out right away |
| Someone left | Tap **Edit**, then **Turn off access** |

### Sales

![Sales page](images/09-sales-en.webp)

See sales by day, by month or for all time. Only paid bills count. Each payment names the person who took it. **Print report** prints the page or saves it as a PDF.

**Closed without full payment** lists tables that were closed with money left: how much, why, and by whom.

> A day runs from 6 in the morning to 6 the next morning. A sale at 1 at night is therefore part of the day before.

### Reviews

![Reviews page](images/13-reviews-en.webp)

What guests wrote after their meal. Only you and your managers see it.

### Settings

![Settings page](images/11-settings-en.webp)

Set the logo, colour, guest Wi-Fi, VAT and Google review link here. Tap **Save** after a change. Guests see the Wi-Fi password once their first order is confirmed.

### Your TableOS plan

![Plan and payment page](images/10-plan-en.webp)

| Plan | Price | Tables |
|---|---|---|
| Trial | Free for 14 days | Up to 10 |
| Basic | ৳1,500 a month | Up to 25 |
| Pro | ৳3,500 a month | 26 and more |

1. Open **Plan and payment** from **Settings**.
2. Choose the plan, then bKash or Nagad.
3. Use **Send Money** to the number on the page.
4. Write the **TrxID** from the message and the number you sent from.
5. Tap **Send payment details**.

A month is added once TableOS finds the money. Days that are left are not lost. The admin reminds you from 7 days before the end. Everything keeps working for 3 more days after the last day. Then the menu and staff screens close until you pay. Nothing is deleted.

### Change your email or password

![Email and password page](images/12-account-en.webp)

1. In **Settings**, tap **Change email or password**.
2. Write the new email or the new password.
3. Fill in your current password and save.

A new password signs out every other phone and computer.

> **Careful:** No mail is sent to check a new email. Compare every letter before you save. The old email stops working right away. If you saved a typo, sign in with exactly that wrong spelling and correct it on this page.

## Manager

A manager signs in with a PIN on their own phone and sees the same admin as the owner. [The owner's part](#owner) explains each page.

**Sign in**

1. Ask the owner to link your phone once.
2. Enter your PIN on the **Staff sign in** page.

**Only the owner can**

- Delete a table (you can turn one off)
- Change the restaurant code
- Add or change managers, or see their PINs
- Pay for the TableOS plan

**Every day**

1. Before opening, look in **Menu** at what is marked sold out, and whether that is still true.
2. In **Staff**, check that everyone working today has a linked phone.
3. When it is busy, keep the **Waiter screen** open. Orders and calls that nobody took show up there.
4. After closing, compare the cash with **Sales**, and look at **Closed without full payment**.

## Waiter

### Sign in

<img src="images/20-pin-en.webp" alt="Page to enter the PIN" width="260">

**The first time**

1. Ask the owner or a manager to tap **Phone** next to your name.
2. Scan the QR code with the camera of your phone.
3. Tap **Link this phone**.

**Every day**, enter your 4-digit PIN and tap **Sign in**. After 12 hours you enter it again.

> Add the page to your phone's home screen from the browser menu, so that you find it again. If you lose it, tap **Sign in with a staff PIN** on the TableOS sign-in page.

### Your to-do list

<img src="images/21-waiter-todo-en.webp" alt="To-do list of a waiter" width="260">

Everything new appears in **To do** on its own, with a sound. The speaker at the top turns the sound on or off.

| What comes in | What you do |
|---|---|
| **Ready to serve** | Bring it to the table and tap **Mark served** |
| **Guests calling** | Tap **On my way**, and **Done** when it is done |
| **New orders** | Go to the table, check the order, choose the cooking time, tap **Send to kitchen** |
| **Payments** | When you have the money, tap **Mark paid** or **Paid, close table** |

If an order is wrong, tap **Decline**. This cannot be undone.

> When a guest pays with bKash or Nagad, you see their transaction ID. Check that the money really arrived on the restaurant's phone before you tap **Mark paid**. TableOS does not check it for you.

### Tables

<img src="images/22-waiter-tables-en.webp" alt="All tables" width="260"> <img src="images/23-waiter-table-en.webp" alt="Orders and bill of one table" width="260">

**Tables** at the bottom shows every table. A yellow one has something waiting. A green one is paid but still open: close it when the guests have left. Tap a table to see its orders and what is left to pay.

If a guest gives you money without asking for the bill on the phone, tap **Guest paid me**, choose how they paid, and tap the button with the amount.

### Close a table

<img src="images/24-close-unpaid-en.webp" alt="Closing a table that is not fully paid" width="260">

Close the table when the guests leave. Otherwise the next guests land in the same bill.

- **If money is left**, you choose a reason. The owner sees the amount, the reason and your name.
- **Orders that are not ready** are cancelled when you close.
- **If food was cancelled after the guest paid**, give the money back first and tap **I gave it back**. Then close the table.

## Kitchen

### Cook an order

![Kitchen screen](images/30-kitchen-en.webp)

An order arrives here once a waiter has confirmed it, not before. You sign in with a PIN, [like a waiter](#sign-in).

1. Tap **Start cooking** on an order under **New**.
2. You can tick the dishes you finished. The ticks are only for yourself.
3. Tap **Food is ready** when all of it is done. The waiter sees it right away.

A guest's note, such as less spicy, stands in colour under the dish. When an order is late, you see by how many minutes.

If you cannot cook it, tap **Cancel** and also tell the waiter. A guest who has already paid must get the money back.

### When a dish runs out

![List of sold-out dishes](images/31-sold-out-en.webp)

1. Tap **Sold-out dishes** at the top.
2. Tap **Mark sold out** next to the dish.

Guests can no longer order it. Tap **Put back** when you have it again.

## Guest

### Order

<img src="images/40-guest-menu-en.webp" alt="Menu on a phone" width="260"> <img src="images/41-guest-dish-en.webp" alt="One dish" width="260"> <img src="images/42-guest-cart-en.webp" alt="Cart" width="260">

1. Scan the QR code on the table with the camera of your phone. The menu opens.
2. Choose বাংলা or English at the top.
3. Tap a dish, choose the portion, add a note if you like, and tap **Add to cart**.
4. Tap **View cart** and check everything.
5. Tap **Send order**.

A waiter comes to confirm, and then the kitchen starts. Everyone at the table can order from their own phone, and it all goes on one bill.

### Follow your order

<img src="images/43-guest-orders-en.webp" alt="Where the order is" width="260">

**Orders** shows whether your order is accepted, cooking or ready. The page updates on its own. To change an order you already sent, tell a waiter.

### Call a waiter

<img src="images/45-guest-waiter-en.webp" alt="Page to call a waiter" width="260">

On **Waiter** you can ask for water, help or the bill. After one call you can call again in 45 seconds.

### Pay

<img src="images/44-guest-bill-en.webp" alt="Bill page" width="260">

1. Open **Bill**.
2. Choose **Whole bill**, **Split equally** or **By dish**.
3. Tap **Cash** or **Card**. A waiter comes to take the payment.

To pay with bKash or Nagad, first send the money to the restaurant's number, then write the transaction ID from your message and tap **Send**. Ask the waiter for the number. Nothing is charged from this page.

### Wi-Fi, games and feedback

<img src="images/46-guest-more-en.webp" alt="Wi-Fi and games" width="260">

**More** has the Wi-Fi password and a few games for the wait. Both open once your first order is confirmed. After the meal you can leave feedback on the same page. Only the restaurant sees it.

## When something goes wrong

| You see | Do this |
|---|---|
| **No connection** | Check the Wi-Fi or mobile data. The list catches up on its own |
| **This phone is not linked to a restaurant yet** | Ask the owner or a manager to link it again. Clearing the browser data also causes this |
| **Too many tries** | Wait as many minutes as it says |
| The owner forgot the password | Contact TableOS by the phone or email at the bottom of the sign-in page |
| **Your table is closed** | Scan the QR code on the table again to order |
| The QR code does not open the menu | The owner looks in **Tables** whether the table is turned off or the printed code is an old one |
| **Someone already changed this** | Nothing to do. Someone else did it, and the list is right now |
| A table does not close | The screen says why: money has to go back to the guest, or food they paid for is not ready |
