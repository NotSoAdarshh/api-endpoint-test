import express from 'express';

const app = express();
const PORT = process.env.PORT || 5050;

app.get('/', (req, res) => {
  const data = [
    { id: 1, first_name: "Steffie", last_name: "Ecles", email: "secles0@google.co.uk", gender: "Female" },
    { id: 2, first_name: "Eldon", last_name: "Yglesia", email: "eyglesia1@hostgator.com", gender: "Male" },
    { id: 3, first_name: "Suzie", last_name: "Slavin", email: "sslavin2@ca.gov", gender: "Female" },
    { id: 4, first_name: "Weber", last_name: "Dowty", email: "wdowty3@sun.com", gender: "Genderfluid" },
    { id: 5, first_name: "Hollie", last_name: "Seal", email: "hseal4@go.com", gender: "Female" },
    { id: 6, first_name: "Marie-ann", last_name: "Dauber", email: "mdauber5@java.com", gender: "Female" },
    { id: 7, first_name: "Fitz", last_name: "McCorkindale", email: "fmccorkindale6@networkadvertising.org", gender: "Bigender" },
    { id: 8, first_name: "Krystalle", last_name: "Kochel", email: "kkochel7@opensource.org", gender: "Female" },
    { id: 9, first_name: "Iver", last_name: "Fratson", email: "ifratson8@drupal.org", gender: "Male" },
    { id: 10, first_name: "Seana", last_name: "Paoletti", email: "spaoletti9@ox.ac.uk", gender: "Female" }
  ];

  // Sends a blank page that logs the data in the browser's DevTools console
  res.send(`
    <!DOCTYPE html>
    <html>
      <head><title>API Data</title></head>
      <body>
        <script>
          console.log(${JSON.stringify(data)});
        </script>
      </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`The app is listening on port ${PORT}`);
});