# DATS 24 électricité

Dynamic electricity contract: the hourly price of your DATS 24 contract in Gladys.

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **DATS 24 électricité** and click **Install**. The integration is meant for Belgium.

## Where the prices come from

DATS 24 does not publish an open API for its dynamic contract. The integration reads the **Belgian day-ahead market** prices from the free [Energy-Charts](https://api.energy-charts.info/) service (cloud, no account, no key) and adds the terms of your contract. The result is an **estimate** of your all-in price, not your invoice.

## Configuration

Open the **Configuration** tab and enter the terms of your contract, then use **Test the price service**.

- **Supplier margin** (ct/kWh, excluding VAT): the margin added to the spot price, see your contract.
- **Network costs and levies** (ct/kWh, excluding VAT): see your invoice.
- **VAT** (%): 6 by default.
- **Cheap below / Expensive above** (ct/kWh, VAT included): the limits of the price levels.

## Device

Add the **DATS 24 dynamic price** device found in the Discovery tab. It shows the **current price** and the **next price** in EUR/kWh, refreshed every minute, with history.

## Scenes and dashboards

- **Trigger – Price level changed**: fires when the price becomes cheap, normal or expensive. Filter on the new level; variables: new and previous level, price, next price.
- **Action – Refresh the prices**: reads the market again; outputs the price and the level.
- **Action – Find the cheapest hours**: finds the cheapest run of 1 to 24 consecutive hours in the known prices (tomorrow's prices appear in the early afternoon); outputs whether it was found, the start (ISO date), the minutes before it starts and the average price. Use it to start a heater or a charger.
- **Widget – Electricity price**: current price, level, next price, cheapest hour, a curve of the next 24 hours and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-dats-24-electricite/issues).
