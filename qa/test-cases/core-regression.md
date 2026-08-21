# Core regression suite

## Authentication and roles

- Load seller profiles, reject invalid PIN, restore a valid session, and log out.
- Confirm Seller cannot call Manager/Admin actions and Manager cannot administer sellers.
- Confirm disabled sellers cannot authenticate or keep privileged access.

## Sales and orders

- Create, update, change status, and delete a `TST-QA-` order.
- Verify duplicate submissions do not create duplicate orders.
- Verify conflict errors preserve the newest saved order.

## Receiving

- Create, update, and delete a `TST-QA-` pork receipt.
- Verify amount/weight/unit-cost calculations and three-decimal weight behavior.
- Verify Seller access is rejected.

## Products and prices

- Load products, update one price, and batch-update prices.
- Create and delete only a `TST-QA-` product in category `other`.
- Confirm catalog deletion does not erase historical order or receipt item text.

## Failure behavior

- Verify loading controls prevent duplicate writes.
- Verify timeout, invalid response, unauthorized, forbidden, not-found, and conflict messages.
- Confirm no token, PIN, customer payload, or Sheet contents appear in console output.
