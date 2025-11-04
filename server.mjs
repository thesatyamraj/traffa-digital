import express from "express";
import cors from "cors";
import session from "express-session";
import { Sequelize, DataTypes } from "sequelize";
import AdminJS from "adminjs";
import AdminJSExpress from "@adminjs/express";
import AdminJSSequelize from "@adminjs/sequelize";

// Register the Sequelize adapter for AdminJS
AdminJS.registerAdapter({
  Resource: AdminJSSequelize.Resource,
  Database: AdminJSSequelize.Database,
});

const app = express();
app.use(cors());
app.use(express.json());

const sequelize = new Sequelize(
  "traffa",
  "root",
  "Rajktr@01",
  {
    host: "localhost",
    dialect: "mysql",
    logging: false,
  }
);

const Booking = sequelize.define(
  "bookings",
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: DataTypes.STRING,
    email: DataTypes.STRING,
    phone: DataTypes.STRING,
    company: DataTypes.STRING,
    service: DataTypes.STRING,
    message: DataTypes.TEXT,
    datetime: DataTypes.DATE,
  },
  { timestamps: false }
);

await sequelize.sync();

app.post("/api/book", async (req, res) => {
  try {
    const booking = await Booking.create(req.body);
    res.json({ success: true, id: booking.id });
  } catch (err) {
    res.status(500).json({ error: "Database error", details: err });
  }
});

const ADMIN = {
  email: "satyamrajktr@gmail.com",
  password: "Satyam@1234"
};

app.use(
  session({
    resave: false,
    saveUninitialized: true,
    secret: "qwertyuiopasdfghjklzxcvbnm123456789"
  })
);

const adminJs = new AdminJS({
  rootPath: "/admin",
  resources: [{ resource: Booking, options: {} }]
});

const router = AdminJSExpress.buildAuthenticatedRouter(
  adminJs,
  {
    authenticate: async (email, password) => {
      if (email === ADMIN.email && password === ADMIN.password) {
        return ADMIN;
      }
      return null;
    },
    cookiePassword: "qwertyuiopasdfghjklzxcvbnm123456789",
  }
);

app.use(adminJs.options.rootPath, router);

app.listen(3001, () =>
  console.log("🚀 Server running on http://localhost:3001")
);
