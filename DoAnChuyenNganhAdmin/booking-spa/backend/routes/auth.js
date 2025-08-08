//backend/routes/auth.js
const mysql = require("mysql2");
const moment = require("moment");

const express = require("express");
const router = express.Router();
const connection = require("../db"); // Adjust the path if needed

// Login endpoint
router.post("/login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  // Query to find the user by email
  const query = "SELECT * FROM users WHERE username = ? AND password = ?";
  connection.query(query, [username, password], (err, results) => {
    if (err) {
      console.error("Error querying database:", err);
      return res.status(500).json({ message: "Server error" });
    }
    console.log(results);

    if (results.length === 0) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Successful login
    const user = results[0];
    res.status(200).json({ message: "Login successful", user });
  });
});
router.get("/service", (req, res) => {
  connection.query("SELECT * from services", (err, results) => {
    if (err) {
      return res
        .status(500)
        .json({ message: "Database connection error", error: err });
    }
    res
      .status(200)
      .json({ message: "Database connected successfully", solution: results });
  });
});

router.post("/appointments", (req, res) => {
  const {
    UserID,
    CustomerName,
    CustomerPhone,
    ServiceID,
    DateSlot,
    Status,
    BookedByEmployeeID,
  } = req.body;

  const query = `INSERT INTO appointments (UserID, CustomerName, CustomerPhone, ServiceID, DateSlot, Status, BookedByEmployeeID) VALUES (?, ?, ?, ?, ?, ?, ?)`;

  connection.query(
    query,
    [
      UserID,
      CustomerName,
      CustomerPhone,
      ServiceID,
      DateSlot,
      Status,
      BookedByEmployeeID,
    ],
    (err, results) => {
      if (err) {
        return res.status(500).json({ error: error.message });
      }

      res.status(201).json({
        message: "Appointment booked successfully",
        AppointmentID: results.insertId,
      });
    }
  );
});
router.get("/availableSlots", (req, res) => {
  const { serviceId } = req.query;

  if (!serviceId) {
    return res.status(400).json({ error: "ServiceID is required" });
  }

  const query = `SELECT * FROM timeslots WHERE ServiceID = ? AND DateSlot >= CURDATE();`;
  connection.query(query, [serviceId], (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(results);
  });
});

router.get("/bookings", async (req, res) => {
  const sql = `SELECT 
      appointments.AppointmentID,
      users.FullName AS CustomerName,
      users.UserID AS email,
      services.ServiceName,
      DATE_FORMAT(appointments.DateSlot, '%Y-%m-%d') AS DateSlot,
      appointments.StartTime,
      appointments.Status,
      services.Price
    FROM appointments
    JOIN users ON appointments.UserID = users.UserID
    JOIN services ON appointments.ServiceID = services.ServiceID ORDER BY appointments.Status ASC, appointments.AppointmentID DESC`;

  connection.query(sql, (err, results) => {
    if (err) {
      return res
        .status(500)
        .json({ message: "Database connection error", error: err });
    }
    res
      .status(200)
      .json({ message: "Database connected successfully", solution: results });
  });
});
router.put("/bookings/:bookingId", async (req, res) => {
  const { bookingId } = req.params; // Extract booking ID from URL
  const { Status } = req.body; // Extract the new status from the request body

  if (!bookingId) {
    return res.status(400).json({ error: "Booking ID is required" });
  }

  if (typeof Status === "undefined") {
    return res.status(400).json({ error: "Status is required" });
  }

  try {
    const result = await connection.execute(
      `
      UPDATE appointments 
      SET Status = ? 
      WHERE AppointmentID = ?
      `,
      [Status, bookingId]
    );
    // Check if result contains the expected affectedRows property
    const affectedRows = result?.[0]?.affectedRows || result?.affectedRows;

    if (affectedRows === 0) {
      return res.status(404).json({ error: "Booking not found" });
    }

    res.status(200).json({ message: "Booking status updated successfully" });
  } catch (error) {
    console.error("Error updating booking status:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// router.post("/addUser", async (req, res) => {
//   const { FullName, Username, Password, PhoneNumber, Email } = req.body;

//   if (!FullName || !Username || !Password) {
//     return res.status(400).json({
//       error: "FullName, Username, and Password are required fields.",
//     });
//   }
//   console.log(req.body);

//   try {
//     // Insert user into the database
//     const [result] = await connection.execute(
//       `
//       INSERT INTO users (FullName, Username, Password, PhoneNumber, Email, Role, CreatedDate)
//       VALUES (?, ?, ?, ?, ?, 0, NOW())
//       `,
//       [FullName, Username, Password, PhoneNumber || null, Email || null]
//     );

//     const newUserId = result.insertId;

//     res.status(201).json({
//       message: "User added successfully.",
//       UserID: newUserId,
//     });
//   } catch (error) {
//     console.error("Error adding new user:", error);
//     res.status(500).json({
//       error: "An error occurred while adding the user.",
//     });
//   }
// });

router.post("/addUser", (req, res) => {
  const {
    Page,
    FullName,
    Username,
    Password,
    PhoneNumber,
    Email,
    ServiceID,
    DateSlot,
    StartTime,
    BookedByEmployeeID,
  } = req.body;

  if (!FullName || !Username || !Password) {
    return res.status(400).json({
      error:
        "FullName, Username, Password, ServiceID, and DateSlot are required fields.",
    });
  }

  const userQuery = `
    INSERT INTO users (FullName, Username, Password, PhoneNumber, Email, Role, CreatedDate)
    VALUES (?, ?, ?, ?, ?, 0, NOW())
  `;

  connection.query(
    userQuery,
    [FullName, Username, Password, PhoneNumber || null, Email || null],
    (userErr, userResults) => {
      if (userErr) {
        return res.status(500).json({ error: userErr.message });
      }

      const newUserId = userResults.insertId;

      if (Page === "SignUp") {
        // If it's a "SignUp", respond right after user creation
        return res.status(201).json({
          message: "User added successfully",
          UserID: newUserId,
        });
      }

      const appointmentQuery = `
      INSERT INTO appointments (UserID, ServiceID, DateSlot, Status, BookedByEmployeeID, StartTime)
      VALUES (?, ?, ?, 1, ?, ?)
      `;
      res.status(201).json({
        message: "User and appointment added successfully",
        UserID: newUserId,
      });
      // connection.query(
      //   appointmentQuery,
      //   [newUserId, ServiceID, DateSlot, BookedByEmployeeID || null, StartTime],
      //   (appointmentErr, appointmentResults) => {
      //     if (appointmentErr) {
      //       return res.status(500).json({ error: appointmentErr.message });
      //     }

      //     res.status(201).json({
      //       message: "User and appointment added successfully",
      //       UserID: newUserId,
      //       AppointmentID: appointmentResults.insertId,
      //     });
      //   }
      // );
    }
  );
});
router.get("/findUserByPhoneNumber", (req, res) => {
  const { phone } = req.query;

  if (!phone) {
    return res.status(400).json({ error: "Phone number is required" });
  }

  const query = "SELECT * FROM users WHERE PhoneNumber = ?";
  connection.query(query, [phone], (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (results.length > 0) {
      res.json({ exists: true, user: results[0] });
    } else {
      res.json({ exists: false });
    }
  });
});
router.post("/bookServiceWithPhone", (req, res) => {
  const { PhoneNumber, ServiceID, DateSlot, Status, BookedByEmployeeID } =
    req.body;

  if (!PhoneNumber || !ServiceID || !DateSlot) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  // Check if user exists by phone number
  const findUserQuery = `SELECT UserID FROM users WHERE PhoneNumber = ?`;

  connection.query(findUserQuery, [PhoneNumber], (err, results) => {
    if (err) {
      return res
        .status(500)
        .json({ error: "Database error while finding user." });
    }
    // console.log(results);

    if (results.length > 0) {
      // User exists, proceed to book appointment
      const userID = results[0].UserID;

      const bookAppointmentQuery = `
        INSERT INTO appointments (UserID, ServiceID, DateSlot, Status, BookedByEmployeeID)
        VALUES (?, ?, ?, ?, ?)
      `;

      connection.query(
        bookAppointmentQuery,
        [userID, ServiceID, DateSlot, Status, BookedByEmployeeID],
        (err, bookingResults) => {
          if (err) {
            return res
              .status(500)
              .json({ error: "Database error while booking appointment." });
          }

          res.status(201).json({
            message: "Appointment booked successfully.",
            AppointmentID: bookingResults.insertId,
          });
        }
      );
    } else {
      // User doesn't exist, return response to create new user
      res
        .status(404)
        .json({ message: "User not found. Create a new user to proceed." });
    }
  });
});

app.get("/customer-bookings", async (req, res) => {
  const query = `
      SELECT 
        userid, 
        COUNT(*) AS BookingCount 
      FROM appointments 
      WHERE Status = 3 
      GROUP BY userid
    `;
  connection.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (results.length > 0) {
      res.json({ exists: true, user: results[0] });
    } else {
      res.json({ exists: false });
    }
  });

  // try {
  //   const query = `
  //     SELECT
  //       userid,
  //       COUNT(*) AS BookingCount
  //     FROM appointments
  //     WHERE Status = 3
  //     GROUP BY userid
  //   `;
  //   const result = await connection.query(query);
  //   res.status(200).json(result.rows);
  // } catch (error) {
  //   res.status(500).json({ error: "Failed to fetch booking counts." });
  // }
});

module.exports = router;
