import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/**
 * Lazy-loaded Recharts analytics pair (LineChart + BarChart) styled in brand red (#E11D48) + slate (#64748B).
 */
export default function AnalyticsCharts({
  barData = [],
  barDataKey = "sold",
  barTitle = "Tickets sold by event",
  lineData = [],
  lineDataKey = "revenue",
  lineTitle = "Revenue trend",
}) {
  if (!barData.length && !lineData.length) return null;

  return (
    <div className="charts-grid">
      {barData.length > 0 && (
        <div className="card chart-card">
          <h3>{barTitle}</h3>
          <div style={{ width: "100%", height: 240 }}>
            <ResponsiveContainer>
              <BarChart
                data={barData}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="name"
                  stroke="#64748B"
                  tick={{ fill: "#64748B", fontSize: 12 }}
                />
                <YAxis
                  stroke="#64748B"
                  tick={{ fill: "#64748B", fontSize: 12 }}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: "8px",
                    color: "#0F172A",
                    fontSize: "13px",
                  }}
                />
                <Bar
                  dataKey={barDataKey}
                  fill="#E11D48"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {lineData.length > 0 && (
        <div className="card chart-card">
          <h3>{lineTitle}</h3>
          <div style={{ width: "100%", height: 240 }}>
            <ResponsiveContainer>
              <LineChart
                data={lineData}
                margin={{ top: 10, right: 12, left: -8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="name"
                  stroke="#64748B"
                  tick={{ fill: "#64748B", fontSize: 12 }}
                />
                <YAxis
                  stroke="#64748B"
                  tick={{ fill: "#64748B", fontSize: 12 }}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: "8px",
                    color: "#0F172A",
                    fontSize: "13px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey={lineDataKey}
                  stroke="#E11D48"
                  strokeWidth={2.5}
                  dot={{ fill: "#0F172A", strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, fill: "#E11D48" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
