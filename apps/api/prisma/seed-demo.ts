import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const BRANCH_ID = "00000000-0000-0000-0000-000000000001";

async function main() {
  await prisma.branch.upsert({
    where: { id: BRANCH_ID },
    update: {},
    create: {
      id: BRANCH_ID,
      name: "Main Branch Downtown",
      address: "123 Nile Street, Cairo",
      phone: "0223456789",
      isActive: true,
    },
  });

  const passwordHash = await bcrypt.hash("demo123", 12);

  const demoWaiter = await prisma.user.upsert({
    where: { email: "waiter@demo.com" },
    update: {},
    create: {
      name: "Demo Waiter",
      email: "waiter@demo.com",
      passwordHash,
      role: "WAITER",
      branchId: BRANCH_ID,
    },
  });

  await prisma.user.upsert({
    where: { email: "manager@demo.com" },
    update: {},
    create: {
      name: "Demo Manager",
      email: "manager@demo.com",
      passwordHash,
      role: "BRANCH_MANAGER",
      branchId: BRANCH_ID,
    },
  });

  await prisma.user.upsert({
    where: { email: "kitchen@demo.com" },
    update: {},
    create: {
      name: "Demo Kitchen",
      email: "kitchen@demo.com",
      passwordHash,
      role: "KITCHEN",
      branchId: BRANCH_ID,
    },
  });

  await prisma.reservation.deleteMany({ where: { branchId: BRANCH_ID } });
  await prisma.orderItem.deleteMany({ where: { order: { branchId: BRANCH_ID } } });
  await prisma.order.deleteMany({ where: { branchId: BRANCH_ID } });
  await prisma.menuItemIngredient.deleteMany({ where: { menuItem: { branchId: BRANCH_ID } } });
  await prisma.menuItem.deleteMany({ where: { branchId: BRANCH_ID } });
  await prisma.inventoryItem.deleteMany({ where: { branchId: BRANCH_ID } });
  await prisma.table.deleteMany({ where: { branchId: BRANCH_ID } });

  const invRecords = await Promise.all(
    ([
      { itemName: "Chicken Breast", unit: "kg", quantityInStock: 20, reorderThreshold: 5, supplier: "Farm Fresh Co." },
      { itemName: "Lettuce", unit: "kg", quantityInStock: 10, reorderThreshold: 3, supplier: "Green Gardens" },
      { itemName: "Tomato Sauce", unit: "liter", quantityInStock: 15, reorderThreshold: 5, supplier: "Italiano Imports" },
      { itemName: "Pasta", unit: "kg", quantityInStock: 25, reorderThreshold: 8, supplier: "Pasta Bella" },
      { itemName: "Olive Oil", unit: "liter", quantityInStock: 8, reorderThreshold: 3, supplier: "Mediterranean Delights" },
    ] as const).map((item) =>
      prisma.inventoryItem.create({ data: { branchId: BRANCH_ID, ...item } })
    )
  );

  const menuRecords = await Promise.all(
    ([
      { name: "Grilled Chicken Salad", description: "Fresh greens topped with grilled chicken", price: 12.99, category: "Main Course" },
      { name: "Spaghetti Bolognese", description: "Classic Italian pasta with meat sauce", price: 14.99, category: "Main Course" },
      { name: "Caesar Salad", description: "Crisp romaine with Caesar dressing", price: 10.99, category: "Appetizer" },
      { name: "Garlic Bread", description: "Toasted bread with garlic butter", price: 5.99, category: "Appetizer" },
      { name: "Margherita Pizza", description: "Classic tomato, mozzarella, basil", price: 13.99, category: "Main Course" },
      { name: "Chocolate Lava Cake", description: "Warm cake with molten center", price: 8.99, category: "Dessert" },
      { name: "Tiramisu", description: "Coffee-flavored Italian dessert", price: 7.99, category: "Dessert" },
      { name: "Mint Lemonade", description: "Refreshing homemade lemonade", price: 3.99, category: "Beverage" },
    ] as const).map((item) =>
      prisma.menuItem.create({ data: { branchId: BRANCH_ID, ...item } })
    )
  );

  const tables = await Promise.all(
    [2, 4, 2, 6, 4].map((capacity, i) =>
      prisma.table.create({
        data: { branchId: BRANCH_ID, tableNumber: i + 1, capacity },
      })
    )
  );

  await prisma.menuItemIngredient.createMany({
    data: [
      { menuItemId: menuRecords[0]!.id, inventoryItemId: invRecords[1]!.id, quantityUsed: 1 },
      { menuItemId: menuRecords[0]!.id, inventoryItemId: invRecords[0]!.id, quantityUsed: 0.5 },
    ],
  });

  await prisma.order.create({
    data: {
      branchId: BRANCH_ID,
      tableId: tables[0]!.id,
      waiterId: demoWaiter.id,
      status: "PENDING",
      totalAmount: Number(menuRecords[1]!.price) + Number(menuRecords[3]!.price) * 2,
      items: {
        create: [
          { menuItemId: menuRecords[1]!.id, quantity: 1, unitPrice: menuRecords[1]!.price },
          { menuItemId: menuRecords[3]!.id, quantity: 2, unitPrice: menuRecords[3]!.price },
        ],
      },
    },
  });

  await prisma.table.update({
    where: { id: tables[0]!.id },
    data: { status: "OCCUPIED" },
  });

  await prisma.reservation.create({
    data: {
      branchId: BRANCH_ID,
      tableId: tables[2]!.id,
      customerName: "Ahmed Elewaa",
      phoneNumber: "01099999999",
      numberOfGuests: 3,
      reservationDate: new Date(Date.now() + 3600000 * 2),
    },
  });

  await prisma.reservation.create({
    data: {
      branchId: BRANCH_ID,
      tableId: tables[3]!.id,
      customerName: "Sarah Smith",
      phoneNumber: "01088888888",
      numberOfGuests: 5,
      reservationDate: new Date(Date.now() + 3600000 * 3),
    },
  });

  console.log("Demo seed complete:");
  console.log(`  Manager:     manager@demo.com / demo123`);
  console.log(`  Waiter:      waiter@demo.com / demo123`);
  console.log(`  Kitchen:     kitchen@demo.com / demo123`);
  console.log(`  Tables:      ${tables.length} created`);
  console.log(`  Menu items:  ${menuRecords.length} created`);
  console.log(`  Inventory:   ${invRecords.length} items created`);
  console.log(`  Orders:      1 (PENDING, Table ${tables[0]!.tableNumber})`);
  console.log(`  Reservations: 2 created`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
