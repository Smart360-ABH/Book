/*
===========================================================================
Welcome to your Cloud Code!
---------------------------------------------------------------------------
In the next sections, you'll see examples of how Parse Cloud Code works.
===========================================================================
*/

// Cloud Functions: Are custom functions that allow to execute logic on the backend.

// If you want, just uncomment the commented function blocks and deploy.
// And use the commented curls in your terminal

/*
Parse.Cloud.define("hello", async (request) => {
    console.log("Hello from Cloud Code!");
    return "Hello from Cloud Code!";
});
*/

// To see it working, you only need to call it through SDK or REST API.
// Here is how you have to call it via REST API:

/* 
curl -X POST \
  -H "X-Parse-Application-Id: XLiNP1wljZYgnjhgjy4RHrjvKx3OLKI6OCMwZQvA" \
  -H "X-Parse-REST-API-Key: tijJJClmAzh25ThUV81xWcyyf6BUK6Sco9QBJNhV" \
  https://parseapi.back4app.com/functions/hello
*/


// This example creates an object in your class.

/*
Parse.Cloud.define("createObject", async (request) => {
  const b4aClass = new Parse.Object("B4aSampleClass");
  b4aClass.set("name", request.params.name);
  b4aClass.set("value", request.params.value);
  await b4aClass.save(null, { useMasterKey: true });
  return "Object created successfully!";
});
*/

// Cloud Triggers: Is a function that automatically runs when certain events happen in your database classes. — such as when an object is saved, updated, deleted, or queried.

/*
Parse.Cloud.beforeSave("B4aSampleClass", (request) => {
  // Set value property to 0 if not send 
  if (request.object.get("value") === undefined) {
    request.object.set("value", 0);
  }
});
*/

// You can use the createObject function created earlier and omit the value property to see the trigger in action.
// The trigger will set the value property with 0

/* 
curl -X POST \
  -H "X-Parse-Application-Id: XLiNP1wljZYgnjhgjy4RHrjvKx3OLKI6OCMwZQvA" \
  -H "X-Parse-REST-API-Key: tijJJClmAzh25ThUV81xWcyyf6BUK6Sco9QBJNhV" \
  -H "Content-Type: application/json" \
  -d '{"name":"b4aObject2"}' \
  https://parseapi.back4app.com/functions/createObject
*/

// Now we can retrieve the object created with this function:

/*
Parse.Cloud.define("getObjects", async (request) => {
  const query = new Parse.Query("B4aSampleClass");
  const objects = await query.find({ useMasterKey: true });

  return objects.map(obj => ({
    id: obj.id,
    name: obj.get("name"),
    value: obj.get("value"),
  }));
});
*/

// Here is how you have to call it via REST API:

/*
curl -X POST \
  -H "X-Parse-Application-Id: XLiNP1wljZYgnjhgjy4RHrjvKx3OLKI6OCMwZQvA" \
  -H "X-Parse-REST-API-Key: tijJJClmAzh25ThUV81xWcyyf6BUK6Sco9QBJNhV" \
  -H "Content-Type: application/json" \
  https://parseapi.back4app.com/functions/getObjects
*/


/*
===========================================================================
CUSTOM LOGIC: Stock Management (Added by Assistant)
===========================================================================
*/

// STOCK RETURN LOGIC
// Triggers automatically after an Order is saved.
// If status is 'returned' and it hasn't been processed yet, it restores stock.

Parse.Cloud.afterSave("Order", async (request) => {
    const order = request.object;
    const status = order.get("status");

    // 1. Check if status is "returned" (case-insensitive check)
    const isReturned = status && status.toLowerCase() === "returned";

    // 2. Check idempotent flag to prevent double-counting
    // This avoids adding stock multiple times if the order is saved repeatedly
    const isProcessed = order.get("isStockReturned") === true;

    if (isReturned && !isProcessed) {
        console.log(`🔄 Processing Return for Order ${order.id}`);
        const items = order.get("items") || [];

        // Use Master Key to bypass ACLs for internal updates
        const useMasterKey = { useMasterKey: true };

        for (const item of items) {
            if (item.productId && item.quantity) {
                try {
                    // Find the Product (Inventory)
                    // NOTE: If your class is named 'Inventory' instead of 'Product', change "Product" below to "Inventory".
                    const query = new Parse.Query("Product");
                    const product = await query.get(item.productId, useMasterKey);

                    if (product) {
                        // Restore stock
                        const currentStock = product.get("stock") || 0;
                        const newStock = currentStock + item.quantity;

                        product.set("stock", newStock);

                        await product.save(null, useMasterKey);
                        console.log(`✅ Restored ${item.quantity} units to Product ${item.productId}. New Stock: ${newStock}`);
                    }
                } catch (e) {
                    console.error(`❌ Error updating stock for product ${item.productId}:`, e);
                }
            }
        }

        // 3. Mark Order as Processed
        // This defines that the stock has been returned, so we don't do it again.
        order.set("isStockReturned", true);
        await order.save(null, useMasterKey);
        console.log(`✅ Order ${order.id} marked as fully returned.`);
    }
});


// ===========================================================================
// VENDOR ANALYTICS
// Calculates Revenue and Profit for a specific vendor.
// Usage: Parse.Cloud.run('getVendorStats')
// ===========================================================================

Parse.Cloud.define("getVendorStats", async (request) => {
    const user = request.user;
    if (!user) throw new Parse.Error(401, "Unauthorized");

    // Ensure only vendors can see this
    // You might want to check roles here

    const query = new Parse.Query("Order");
    // Filter orders where this vendor is involved
    // Assuming 'vendorIds' array exists on Order (filled by frontend/backend)
    query.equalTo("vendorIds", user.id);
    query.limit(1000); // Pagination needed for production
    const orders = await query.find({ useMasterKey: true });

    let totalRevenue = 0;
    let totalProfit = 0;
    let salesCount = 0;
    const cities = {};

    for (const order of orders) {
        // Only count completed or shipped orders for revenue? 
        // Or all pending? Let's use 'completed' for confirmed revenue.
        const status = order.get("status");
        if (status === 'completed' || status === 'shipped') {
            const items = order.get("items") || [];
            for (const item of items) {
                if (item.vendorId === user.id) {
                    // Parse Price and Costs
                    const price = Number(item.price || item.purchase_retail || 0);
                    const cost = Number(item.purchase_cost || 0); // Cost price (costPrice)
                    const qty = Number(item.quantity || 0);

                    const revenue = price * qty;
                    const profit = (price - cost) * qty;

                    totalRevenue += revenue;
                    totalProfit += profit;
                    salesCount += qty;
                }
            }

            // Geography Stats
            const city = order.get("city") || order.get("deliveryCity") || "Unknown";
            if (!cities[city]) cities[city] = 0;
            cities[city]++;
        }
    }

    return {
        revenue: totalRevenue,
        profit: totalProfit,
        sales: salesCount,
        geography: cities,
        period: "all-time"
    };
});


// ===========================================================================
// NOTIFICATION LOGIC (Stub)
// ===========================================================================

Parse.Cloud.define("sendOrderNotification", async (request) => {
    // Logic to send Push or Email
    const { orderId, vendorId } = request.params;
    console.log(`[Cloud code] Sending notification for Order ${orderId} to Vendor ${vendorId}`);
    // Integration with OneSignal or Twilio would go here.
    return { sent: true };
});



// Cloud Jobs: Are background routines that can be scheduled or triggered to run automatically, ideal for long-running or maintenance tasks.

/*
Parse.Cloud.job("activeAllObjects", async (request) => {
  const query = new Parse.Query("B4aSampleClass");
  const objects = await query.find({ useMasterKey: true });

  for (const obj of objects) {
    obj.set("isActive", true);
    await obj.save(null, { useMasterKey: true });
  }
});
*/

// This job will add the property 'isActive' to 'true' for all objects
// ** Jobs can be only excute with the Master Key.

// Here is how you have to call it:

/*
curl -X POST \
  -H "X-Parse-Application-Id: XLiNP1wljZYgnjhgjy4RHrjvKx3OLKI6OCMwZQvA" \
  -H "X-Parse-Master-Key: D7WVMK4K1Nb39E18vmnfLVHD1cld5WxT6Fyu8635" \
  https://parseapi.back4app.com/jobs/activeAllObjects
*/


// If you have set a function in another cloud code file, called "test.js" (for example)
// you need to refer it in your main.js, as you can see below:

/* require("./test.js"); */
