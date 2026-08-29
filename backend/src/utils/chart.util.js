

const { ChartJSNodeCanvas } = require("chartjs-node-canvas");

const width = 800;
const height = 300;

const chartJSNodeCanvas = new ChartJSNodeCanvas({ width, height });

exports.generateBarChart = async (labels, data, title) => {

  // 👉 Make labels readable
  // const formattedLabels = labels.map(l => l.replace("_", " "));
  const formattedLabels = labels.map(l =>
  l
    .replace("IN_PROGRESS", "IN PROG")
    .replace("COMPLETED", "DONE")
    .replace("_", " ")
);
  const configuration = {
    type: "bar",
    data: {
      labels: formattedLabels,
      datasets: [
        {
          label: title,
          data: data,
          backgroundColor: [
            "#3498db", // TODO
            "#f39c12", // IN_PROGRESS
            "#9b59b6", // REVIEW
            "#2ecc71", // COMPLETED
            "#e74c3c"  // BLOCKED
          ],
          borderRadius: 6,
          barThickness: 50
        }
      ]
    },
    options: {
      responsive: false,
      layout: {
              padding: {
                bottom: 30
              }
            },
      plugins: {
        legend: {
              display: true,
              position: "bottom",
              labels: {
                color: "#000",
                font: {
                  size: 12
                }
              }
            },
            
        title: {
          display: true,
          text: title,
          color: "#333",
          font: {
            size: 18,
            weight: "bold"
          }
        }
      },
      scales: {
        x: {
          ticks: {
            color: "#000",
            font: {
              size: 12,
              weight: "bold"
            },
            maxRotation: 0,
          minRotation: 0,
          autoSkip: false
          },
          grid: {
            display: false
          }
        },
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1,
            color: "#000"
          }
        }
      }
    }
  };

  return await chartJSNodeCanvas.renderToBuffer(configuration);
};