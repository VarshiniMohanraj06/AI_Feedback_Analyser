
import { useEffect, useState } from 'react'

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts'
import { jsPDF } from 'jspdf'

function Dashboard({ onLogout }) {
  const [reviews, setReviews] = useState([])
  const [activePage, setActivePage] = useState('Dashboard')
  const [reviewText, setReviewText] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [sortBy, setSortBy] = useState('latest')
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedTopic, setSelectedTopic] = useState('')
  const [aiSummary, setAiSummary] = useState(null)
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState('')



const downloadPDF = () => {
    const doc = new jsPDF()

    const W = doc.internal.pageSize.getWidth()
    const H = doc.internal.pageSize.getHeight()
    const M = 15

    const C = {
        purple: [91, 55, 180],
        lightPurple: [243, 238, 255],
        green: [22, 163, 74],
        lightGreen: [220, 252, 231],
        red: [220, 53, 69],
        lightRed: [254, 226, 226],
        yellow: [234, 179, 8],
        lightYellow: [254, 249, 195],
        blue: [37, 99, 235],
        lightBlue: [219, 234, 254],
        grey: [100, 116, 139],
        lightGrey: [241, 245, 249],
        dark: [40, 40, 55],
        white: [255, 255, 255]
    }

    const business = localStorage.getItem('businessName') || 'Business'
    const date = new Date().toLocaleDateString()
    const analysed = positive + negative + neutral

    let y = 20

    const checkPage = (height) => {
        if (y + height > H - 22) {
            doc.addPage()
            y = 22
        }
    }

    const header = (title, subtitle) => {
        doc.setFillColor(...C.purple)
        doc.rect(0, 0, W, 48, 'F')

        doc.setTextColor(...C.white)
        doc.setFont(undefined, 'bold')
        doc.setFontSize(19)
        doc.text(title, M, 19)

        doc.setFont(undefined, 'normal')
        doc.setFontSize(9)
        doc.text(subtitle, M, 29)
        doc.text(`Business: ${business}`, M, 39)

        doc.setFontSize(8)
        doc.text(`Date: ${date}`, W - M, 39, { align: 'right' })

        y = 62
    }

    const sectionTitle = (title) => {
        checkPage(22)

        doc.setFillColor(...C.lightPurple)
        doc.roundedRect(M, y, W - 2 * M, 12, 2, 2, 'F')

        doc.setTextColor(...C.purple)
        doc.setFont(undefined, 'bold')
        doc.setFontSize(11)
        doc.text(title, M + 4, y + 8)

        y += 20
    }

    const footer = () => {
        const count = doc.internal.getNumberOfPages()

        for (let i = 1; i <= count; i++) {
            doc.setPage(i)
            doc.setFillColor(...C.purple)
            doc.rect(0, H - 12, W, 12, 'F')

            doc.setTextColor(...C.white)
            doc.setFontSize(8)
            doc.text(
                `AI Feedback Analyser  |  Page ${i} of ${count}`,
                W / 2,
                H - 4,
                { align: 'center' }
            )
        }
    }

    const drawCard = (x, top, width, height, title, value, color, lightColor) => {
        doc.setFillColor(...lightColor)
        doc.roundedRect(x, top, width, height, 3, 3, 'F')

        doc.setFillColor(...color)
        doc.roundedRect(x, top, 4, height, 2, 2, 'F')

        doc.setTextColor(...C.grey)
        doc.setFont(undefined, 'bold')
        doc.setFontSize(8)
        doc.text(title, x + 9, top + 10)

        doc.setTextColor(...color)
        doc.setFontSize(19)
        doc.text(String(value), x + 9, top + 25)
    }

    const drawBar = (label, value, maxValue, color) => {
        checkPage(20)

        const barX = M + 42
        const barWidth = W - 2 * M - 65
        const percentage = maxValue > 0 ? value / maxValue : 0

        doc.setFont(undefined, 'bold')
        doc.setFontSize(9)
        doc.setTextColor(...C.dark)
        doc.text(label, M, y + 5)

        doc.setFillColor(...C.lightGrey)
        doc.roundedRect(barX, y, barWidth, 7, 2, 2, 'F')

        if (value > 0) {
            doc.setFillColor(...color)
            doc.roundedRect(
                barX,
                y,
                Math.max(2, barWidth * percentage),
                7,
                2,
                2,
                'F'
            )
        }

        doc.setFontSize(8)
        doc.setTextColor(...C.grey)
        doc.text(String(value), W - M, y + 5, { align: 'right' })

        y += 16
    }

    const drawCardText = (title, content, color, lightColor) => {
        const lines = doc.splitTextToSize(
            String(content || 'Not available'),
            W - 2 * M - 18
        )

        const height = Math.max(29, 17 + lines.length * 5)

        checkPage(height + 5)

        doc.setFillColor(...lightColor)
        doc.roundedRect(M, y, W - 2 * M, height, 3, 3, 'F')

        doc.setFillColor(...color)
        doc.roundedRect(M, y, 4, height, 2, 2, 'F')

        doc.setFont(undefined, 'bold')
        doc.setFontSize(9)
        doc.setTextColor(...color)
        doc.text(title, M + 9, y + 10)

        doc.setFont(undefined, 'normal')
        doc.setFontSize(9)
        doc.setTextColor(...C.dark)
        doc.text(lines, M + 9, y + 19)

        y += height + 7
    }

    // PAGE 1: OVERVIEW
    header('BUSINESS INSIGHTS REPORT', 'AI-Powered Customer Feedback Analysis')

    sectionTitle('REVIEW OVERVIEW')

    const gap = 5
    const cardWidth = (W - 2 * M - gap * 2) / 3

    drawCard(M, y, cardWidth, 34, 'TOTAL REVIEWS', reviews.length,
        C.purple, C.lightPurple)

    drawCard(M + cardWidth + gap, y, cardWidth, 34, 'POSITIVE',
        positive, C.green, C.lightGreen)

    drawCard(M + (cardWidth + gap) * 2, y, cardWidth, 34,
        'NEGATIVE', negative, C.red, C.lightRed)

    y += 41

    drawCard(M, y, cardWidth, 34, 'NEUTRAL', neutral,
        C.yellow, C.lightYellow)

    drawCard(M + cardWidth + gap, y, cardWidth, 34, 'PENDING',
        pending, C.grey, C.lightGrey)

    drawCard(M + (cardWidth + gap) * 2, y, cardWidth, 34,
        'POSITIVE RATE',
        `${analysed ? ((positive / analysed) * 100).toFixed(1) : 0}%`,
        C.blue, C.lightBlue)

    y += 48

    sectionTitle('SENTIMENT DISTRIBUTION')

    const sentimentItems = [
        { name: 'Positive', value: positive, color: C.green },
        { name: 'Negative', value: negative, color: C.red },
        { name: 'Neutral', value: neutral, color: C.yellow },
        { name: 'Pending', value: pending, color: C.grey }
    ]

    sentimentItems.forEach(item => {
        drawBar(item.name, item.value, Math.max(...sentimentItems.map(x => x.value), 1), item.color)
    })

    // PAGE 2: TOPIC ANALYSIS
    doc.addPage()
    header('CUSTOMER INSIGHTS', 'Topic-wise feedback distribution')

    sectionTitle('TOP FEEDBACK TOPICS')

    const sortedTopics = topicData
        .slice()
        .sort((a, b) => b.value - a.value)

    if (sortedTopics.length > 0) {
        const topicColors = [C.purple, C.blue, C.green, C.yellow, C.red]

        const maxTopic = Math.max(...sortedTopics.map(t => t.value), 1)

        sortedTopics.forEach((topic, index) => {
            drawBar(
                topic.name,
                topic.value,
                maxTopic,
                topicColors[index % topicColors.length]
            )
        })
    } else {
        drawCardText(
            'TOPIC ANALYSIS',
            'No topic data available yet.',
            C.purple,
            C.lightPurple
        )
    }

    // PAGE 3: AI INSIGHTS
    doc.addPage()
    header('AI BUSINESS RECOMMENDATIONS', 'Generated from analysed customer reviews')

    sectionTitle('AI-GENERATED SUMMARY')

    drawCardText(
        'OVERALL BUSINESS INSIGHT',
        aiSummary?.summary || 'Generate the AI summary to view business insights.',
        C.purple,
        C.lightPurple
    )

    sectionTitle('IMPROVEMENT SUGGESTIONS')

    const suggestions = aiSummary?.suggestions || []

    if (suggestions.length > 0) {
        const suggestionColors = [
            [C.blue, C.lightBlue],
            [C.green, C.lightGreen],
            [C.yellow, C.lightYellow],
            [C.purple, C.lightPurple]
        ]

        suggestions.forEach((suggestion, index) => {
            const selected = suggestionColors[index % suggestionColors.length]

            drawCardText(
                `RECOMMENDATION ${index + 1}`,
                suggestion,
                selected[0],
                selected[1]
            )
        })
    } else {
        drawCardText(
            'AI RECOMMENDATIONS',
            'Generate the AI summary to view improvement suggestions.',
            C.blue,
            C.lightBlue
        )
    }

    footer()

    doc.save('AI_Feedback_Visual_Report.pdf')
}


  const token = localStorage.getItem('token')
  const businessName = localStorage.getItem('businessName')

  // FETCH REVIEWS

const fetchReviews = async () => {
    try {
        const response = await fetch(
            "http://localhost:5000/api/reviews",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (response.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("businessName");
            window.location.reload();
            return;
        }

        if (!response.ok) {
            throw new Error(data.message || "Unable to fetch reviews");
        }

        setReviews(Array.isArray(data) ? data : []);

    } catch (error) {
        console.error("Fetch Reviews Error:", error);
        setMessage(error.message || "Server connection failed");
    }
};
useEffect(() => {
  fetchReviews()
}, [])

// GENERATE AI FEEDBACK SUMMARY
const fetchAISummary = async () => {
    setSummaryLoading(true)
    setSummaryError('')

    try {
        const response = await fetch(
            'http://localhost:5000/api/reviews/summary',
            {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )

        const data = await response.json()

        if (!response.ok) {
            throw new Error(data.message || 'Failed to generate summary')
        }

        setAiSummary(data)

    } catch (error) {
        setSummaryError(error.message)
    } finally {
        setSummaryLoading(false)
    }
}

  // ADD REVIEW
  const addReview = async (e) => {
    e.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      const response = await fetch(
        'http://localhost:5000/api/reviews/manual',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ reviewText })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to add review')
      }

      setReviewText('')
      setMessage('Review added successfully!')
      await fetchReviews()
      setActivePage('Reviews')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  // UPLOAD CSV
  const uploadCSV = async (e) => {
    const file = e.target.files[0]

    if (!file) return

    const formData = new FormData()
    formData.append('file', file)

    setMessage('')
    setLoading(true)

    try {
      const response = await fetch(
        'http://localhost:5000/api/reviews/upload-csv',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'CSV upload failed')
      }

      setMessage(data.message)
      await fetchReviews()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
      e.target.value = ''
    }
  }

  // EDIT REVIEW
  const startEdit = (review) => {
    setEditingId(review._id)
    setEditText(review.reviewText)
    setMessage('')
  }

  const saveEdit = async () => {
    if (!editText.trim()) {
      setMessage('Review cannot be empty')
      return
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/reviews/${editingId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ reviewText: editText })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update review')
      }

      setEditingId(null)
      setEditText('')
      setMessage('Review updated successfully!')
      await fetchReviews()
    } catch (error) {
      setMessage(error.message)
    }
  }

  // DELETE REVIEW
  const deleteReview = async (id) => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this review?'
    )

    if (!confirmDelete) return

    try {
      const response = await fetch(
        `http://localhost:5000/api/reviews/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete review')
      }

      setMessage('Review deleted successfully!')
      await fetchReviews()
    } catch (error) {
      setMessage(error.message)
    }
  }

  // FILTER AND SORT REVIEWS
  const filteredReviews = reviews
    .filter((review) => {
      const matchesSearch = review.reviewText
        .toLowerCase()
        .includes(search.toLowerCase())

      const matchesFilter =
        filter === 'All' || review.sentiment === filter

      return matchesSearch && matchesFilter
    })
    .sort((a, b) => {
      if (sortBy === 'latest') {
        return new Date(b.createdAt) - new Date(a.createdAt)
      }

      if (sortBy === 'oldest') {
        return new Date(a.createdAt) - new Date(b.createdAt)
      }

      const priority = {
        Positive: 1,
        Negative: 2,
        Neutral: 3,
        Pending: 4
      }

      return (priority[a.sentiment] || 5) -
        (priority[b.sentiment] || 5)
    })

  // DASHBOARD COUNTS
  const positive = reviews.filter(
    (r) => r.sentiment === 'Positive'
  ).length

  const negative = reviews.filter(
    (r) => r.sentiment === 'Negative'
  ).length

  const neutral = reviews.filter(
    (r) => r.sentiment === 'Neutral'
  ).length

  const pending = reviews.filter(
    (r) => r.sentiment === 'Pending'
  ).length

  // CHART DATA
  const sentimentData = [
    { name: 'Positive', value: positive },
    { name: 'Negative', value: negative },
    { name: 'Neutral', value: neutral },
    { name: 'Pending', value: pending }
  ]
const chartColors = ['#22c55e', '#ef4444', '#eab308', '#94a3b8']
  const topicData = Object.entries(
  reviews.reduce((counts, review) => {
    const topic = review.topic || 'Uncategorized'

    if (topic !== 'Uncategorized') {
      counts[topic] = (counts[topic] || 0) + 1
    }

    return counts
  }, {})
).map(([name, value]) => ({ name, value }))
const monthlyData = Object.values(
  reviews.reduce((months, review) => {
    const date = new Date(review.createdAt)
    const month = date.toLocaleString('default', {
      month: 'short',
      year: 'numeric'
    })

    if (!months[month]) {
      months[month] = {
        month,
        Positive: 0,
        Negative: 0,
        Neutral: 0
      }
    }

    if (months[month][review.sentiment] !== undefined) {
      months[month][review.sentiment]++
    }

    return months
  }, {})
)

  const menuItems = [
    'Dashboard',
    'Reviews',
    'Upload Reviews',
    'Reports',
    'Settings'
  ]

  return (
    <div className="min-h-screen bg-slate-100 md:flex">

      {/* SIDEBAR */}
      <aside className="bg-purple-800 text-white p-6 md:w-64">

        <h1 className="text-2xl font-bold mb-2">
          Feedback Analyser
        </h1>

        <p className="text-purple-200 text-sm mb-8">
          {businessName}
        </p>

        <nav className="space-y-2">
          {menuItems.map((item) => (
            <button
              key={item}
              onClick={() => {
                setActivePage(item)
                setMessage('')
              }}
              className={`w-full text-left px-4 py-3 rounded-lg ${
                activePage === item
                  ? 'bg-white text-purple-800 font-semibold'
                  : 'hover:bg-purple-700'
              }`}
            >
              {item}
            </button>
          ))}
        </nav>

        <button
          onClick={onLogout}
          className="mt-8 w-full bg-red-500 hover:bg-red-600 py-3 rounded-lg"
        >
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-6 md:p-10">

        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-800">
            {activePage}
          </h2>

          <p className="text-slate-500 mt-1">
            Welcome, {businessName}
          </p>
        </div>

        {message && (
          <div className="bg-purple-100 text-purple-800 p-3 rounded-lg mb-5">
            {message}
          </div>
        )}

        {/* DASHBOARD */}
        {activePage === 'Dashboard' && (
          <>

            {/* STATISTICS CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">

              {[
                ['Total Reviews', reviews.length],
                ['Positive', positive],
                ['Negative', negative],
                ['Neutral', neutral],
                ['Pending', pending]
              ].map(([title, count]) => (
                <div
                  key={title}
                  className="bg-white p-6 rounded-xl shadow-sm"
                >
                  <p className="text-slate-500">{title}</p>

                  <h3 className="text-3xl font-bold mt-2">
                    {count}
                  </h3>
                </div>
              ))}

            </div>

            {/* SENTIMENT ANALYTICS */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">

              {/* PIE CHART */}
              <div className="bg-white p-6 rounded-xl shadow-sm">

                <h3 className="text-xl font-bold mb-5">
                  Sentiment Distribution
                </h3>

                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>

                    <Pie
                      data={sentimentData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label
                    >
                      {sentimentData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={chartColors[index]}
                        />
                      ))}
                    </Pie>

                    <Tooltip />
                    <Legend />

                  </PieChart>
                </ResponsiveContainer>

              </div>

              {/* BAR CHART */}
              <div className="bg-white p-6 rounded-xl shadow-sm">

                <h3 className="text-xl font-bold mb-5">
                  Customer Sentiment Overview
                </h3>

                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={sentimentData}>

                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis dataKey="name" />

                    <YAxis allowDecimals={false} />

                    <Tooltip />

                    <Bar
                      dataKey="value"
                      fill="#7e22ce"
                    />

                  </BarChart>
                </ResponsiveContainer>

              </div>

            </div>
{/* TOPIC-WISE FEEDBACK ANALYSIS */}
<div className="bg-white p-6 rounded-xl shadow-sm mt-8">

  <h3 className="text-lg font-semibold mb-4">
    Topic-wise Feedback Analysis
  </h3>

  {topicData.length > 0 ? (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart
        data={topicData}
        layout="vertical"
        onClick={(data) => {
          if (data && data.activePayload) {
            setSelectedTopic(data.activePayload[0].payload.name)
          }
        }}
      >
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis type="number" allowDecimals={false} />
        <YAxis type="category" dataKey="name" width={100} />
        <Tooltip />
        <Bar
          dataKey="value"
          fill="#0d9488"
          cursor="pointer"
        />
      </BarChart>
    </ResponsiveContainer>
  ) : (
    <p className="text-gray-500">
      Topic analytics will appear after AI analysis classifies reviews.
    </p>
  )}

  {selectedTopic && (
    <div className="mt-5 border-t pt-4">
      <div className="flex justify-between items-center mb-3">
        <h4 className="font-semibold">
          Reviews about {selectedTopic}
        </h4>

        <button
          onClick={() => setSelectedTopic('')}
          className="text-red-500 text-sm"
        >
          Clear
        </button>
      </div>

      {reviews.filter(review => review.topic === selectedTopic).length > 0 ? (
        reviews
          .filter(review => review.topic === selectedTopic)
          .map(review => (
            <div key={review._id} className="border-b py-3">
              <p>{review.reviewText}</p>
              <p className="text-sm text-gray-500">
                {review.sentiment}
              </p>
            </div>
          ))
      ) : (
        <p className="text-gray-500">No reviews found.</p>
      )}
    </div>
  )}

</div>
{/* MONTHLY FEEDBACK TREND */}
<div className="bg-white p-6 rounded-xl shadow-sm mt-8">
  <h3 className="text-lg font-semibold mb-4">
    Monthly Feedback Trends
  </h3>

  <ResponsiveContainer width="100%" height={300}>
    <BarChart data={monthlyData}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis dataKey="month" />
      <YAxis allowDecimals={false} />
      <Tooltip />
      <Legend />
      <Bar dataKey="Positive" fill="#22c55e" />
      <Bar dataKey="Negative" fill="#ef4444" />
      <Bar dataKey="Neutral" fill="#eab308" />
    </BarChart>
  </ResponsiveContainer>
</div>

            {/* RECENT REVIEWS */}
            <div className="bg-white p-6 rounded-xl shadow-sm mt-8">

              <h3 className="text-xl font-bold mb-4">
                Recent Reviews
              </h3>

              {reviews.slice(0, 5).map((review) => (
                <p
                  key={review._id}
                  className="border-b py-3 text-slate-700"
                >
                  {review.reviewText}
                </p>
              ))}

              {reviews.length === 0 && (
                <p className="text-slate-500">
                  No reviews yet.
                </p>
              )}

            </div>

          </>
        )}

        {/* REVIEWS */}
        {activePage === 'Reviews' && (
          <div className="bg-white p-6 rounded-xl shadow-sm">

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">

              <input
                type="text"
                placeholder="Search reviews..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="border rounded-lg p-3"
              />

              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="border rounded-lg p-3"
              >
                <option value="All">All Sentiments</option>
                <option value="Positive">Positive</option>
                <option value="Negative">Negative</option>
                <option value="Neutral">Neutral</option>
                <option value="Pending">Pending</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="border rounded-lg p-3"
              >
                <option value="latest">Latest First</option>
                <option value="oldest">Oldest First</option>
                <option value="sentiment">Sort by Sentiment</option>
              </select>

            </div>

            <button
              onClick={() => {
                setSearch('')
                setFilter('All')
                setSortBy('latest')
              }}
              className="bg-slate-200 px-4 py-2 rounded-lg mb-5"
            >
              Clear Filters
            </button>

            {filteredReviews.map((review) => (
              <div
                key={review._id}
                className="border rounded-xl p-5 mb-4"
              >

                {editingId === review._id ? (
                  <>

                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full border rounded-lg p-3"
                      rows="3"
                    />

                    <div className="flex gap-3 mt-3">

                      <button
                        onClick={saveEdit}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg"
                      >
                        Save
                      </button>

                      <button
                        onClick={() => setEditingId(null)}
                        className="bg-slate-200 px-4 py-2 rounded-lg"
                      >
                        Cancel
                      </button>

                    </div>

                  </>
                ) : (
                  <>

                    <p className="text-slate-800 mb-3">
                      {review.reviewText}
                    </p>

                    <div className="flex flex-wrap justify-between gap-3">

                      <div className="text-sm text-slate-500">
                        Sentiment: {review.sentiment}
                        <br />
                        Topic: {review.topic}
                      </div>

                      <div className="flex gap-2">

                        <button
                          onClick={() => startEdit(review)}
                          className="bg-blue-600 text-white px-4 py-2 rounded-lg"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => deleteReview(review._id)}
                          className="bg-red-600 text-white px-4 py-2 rounded-lg"
                        >
                          Delete
                        </button>

                      </div>

                    </div>

                  </>
                )}

              </div>
            ))}

            {filteredReviews.length === 0 && (
              <p className="text-slate-500">
                No matching reviews found.
              </p>
            )}

          </div>
        )}

        {/* UPLOAD REVIEWS */}
        {activePage === 'Upload Reviews' && (
          <div className="grid md:grid-cols-2 gap-6">

            <div className="bg-white p-6 rounded-xl shadow-sm">

              <h3 className="text-xl font-bold mb-4">
                Add Individual Review
              </h3>

              <form onSubmit={addReview}>

                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Enter customer feedback..."
                  rows="5"
                  required
                  className="w-full border rounded-lg p-3 mb-4"
                />

                <button
                  disabled={loading}
                  className="bg-purple-700 text-white px-6 py-3 rounded-lg"
                >
                  {loading ? 'Please wait...' : 'Add Review'}
                </button>

              </form>

            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm">

              <h3 className="text-xl font-bold mb-4">
                Upload CSV File
              </h3>

              <p className="text-slate-500 mb-4">
                Select a CSV file containing customer reviews.
              </p>

              <input
                type="file"
                accept=".csv"
                onChange={uploadCSV}
                className="w-full border p-3 rounded-lg"
              />

            </div>

          </div>
        )}

        {/* REPORTS */}
{activePage === 'Reports' && (
  <div className="bg-white p-6 rounded-xl shadow-sm">

    <h3 className="text-xl font-bold mb-2">
      Feedback Reports
    </h3>

    <p className="text-slate-500 mb-6">
      View your business feedback summary.
    </p>

    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

      <div className="bg-blue-50 p-5 rounded-xl">
        <p className="text-slate-500">Total Reviews</p>
        <h2 className="text-3xl font-bold">{reviews.length}</h2>
      </div>

      <div className="bg-green-50 p-5 rounded-xl">
        <p className="text-slate-500">Positive</p>
        <h2 className="text-3xl font-bold text-green-600">{positive}</h2>
      </div>

      <div className="bg-red-50 p-5 rounded-xl">
        <p className="text-slate-500">Negative</p>
        <h2 className="text-3xl font-bold text-red-600">{negative}</h2>
      </div>

      <div className="bg-yellow-50 p-5 rounded-xl">
        <p className="text-slate-500">Neutral</p>
        <h2 className="text-3xl font-bold text-yellow-600">{neutral}</h2>
      </div>

    </div>

   <div className="mt-8">

    <h4 className="font-semibold mb-3">
        AI Feedback Summary
    </h4>

    <button
        onClick={fetchAISummary}
        disabled={summaryLoading}
        className="bg-purple-700 text-white px-6 py-3 rounded-lg hover:bg-purple-800 disabled:opacity-50"
    >
        {summaryLoading ? 'Generating AI Summary...' : 'Generate AI Summary'}
    </button>

    {summaryError && (
        <p className="text-red-600 mt-4">
            {summaryError}
        </p>
    )}

    {aiSummary && (
        <div className="mt-6 bg-purple-50 p-5 rounded-xl">

            <h4 className="font-bold mb-3">
                Customer Feedback Analysis
            </h4>

            <p className="text-slate-700">
                {aiSummary.summary}
            </p>

            <h4 className="font-bold mt-6 mb-3">
                Business Improvement Suggestions
            </h4>

            <ol className="list-decimal pl-6 space-y-3">
                {(aiSummary.suggestions || []).map((suggestion, index) => (
                    <li key={index} className="text-slate-700">
                        {suggestion}
                    </li>
                ))}
            </ol>

        </div>
    )}

    <button
        onClick={downloadPDF}
        className="mt-6 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
    >
        Download / Print Report
    </button>

</div>

  </div>
)}

        {/* SETTINGS */}
{activePage === 'Settings' && (
  <div className="bg-white p-6 rounded-xl shadow-sm">

    <h3 className="text-xl font-bold mb-6">
      Account Settings
    </h3>

    <div className="space-y-5">

      <div>
        <label className="block text-sm font-medium mb-2">
          Business Name
        </label>

        <input
          type="text"
          value={localStorage.getItem('businessName') || ''}
          readOnly
          className="w-full border rounded-lg p-3 bg-gray-50"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          Account Status
        </label>

        <p className="text-green-600 font-medium">
          Active
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          Application
        </label>

        <p className="text-slate-600">
          AI Feedback Analyser
        </p>
      </div>

      <div className="border-t pt-5">
        <h4 className="font-semibold text-red-600 mb-2">
          Logout
        </h4>

        <p className="text-slate-500 text-sm mb-4">
          Logout from your business account.
        </p>

        <button
          onClick={onLogout}
          className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700"
        >
          Logout
        </button>
      </div>

    </div>
  </div>
)}

      </main>
    </div>
  )
}

export default Dashboard
