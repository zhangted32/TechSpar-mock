import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  ArrowLeft,
  ChevronRight,
  Filter,
  RefreshCw,
  Search,
  Target,
  TrendingDown,
  BookOpen,
  RotateCcw,
  Tag,
  CalendarDays,
} from "lucide-react";
import { getWrongAnswers, getWrongAnswerTopics, getTopics } from "../api/interview";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE_CLASS = "flex-1 w-full max-w-[1600px] mx-auto px-4 py-6 md:px-7 md:py-8 xl:px-10 2xl:px-12";

const SCORE_COLORS = {
  0: "bg-red-100 text-red-700",
  1: "bg-red-100 text-red-700",
  2: "bg-red-100 text-red-700",
  3: "bg-orange-100 text-orange-700",
  4: "bg-orange-100 text-orange-700",
  5: "bg-yellow-100 text-yellow-700",
  6: "bg-yellow-100 text-yellow-700",
};

const DIFFICULTY_LABELS = {
  1: "简单",
  2: "较易",
  3: "中等",
  4: "较难",
  5: "困难",
};

const DIFFICULTY_COLORS = {
  1: "bg-green-100 text-green-700",
  2: "bg-emerald-100 text-emerald-700",
  3: "bg-blue-100 text-blue-700",
  4: "bg-orange-100 text-orange-700",
  5: "bg-red-100 text-red-700",
};

export default function WrongAnswers() {
  const navigate = useNavigate();
  const [wrongAnswers, setWrongAnswers] = useState([]);
  const [topics, setTopics] = useState([]);
  const [topicOptions, setTopicOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTopic, setSelectedTopic] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [limit] = useState(10);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    loadData();
  }, [selectedTopic, currentPage]);

  async function loadData() {
    setLoading(true);
    try {
      const [answers, topicCounts, allTopics] = await Promise.all([
        getWrongAnswers({
          topic: selectedTopic || undefined,
          limit,
          offset: currentPage * limit,
        }),
        getWrongAnswerTopics(),
        getTopics(),
      ]);
      setWrongAnswers(answers.items);
      setTotal(answers.total);
      setTopics(topicCounts);
      setTopicOptions(Object.entries(allTopics).map(([key, val]) => ({ key, ...val })) || []);
    } catch (error) {
      console.error("Failed to load wrong answers:", error);
    } finally {
      setLoading(false);
    }
  }

  const handleRetry = (item) => {
    navigate(`/interview/${item.session_id}`);
  };

  const filteredAnswers = wrongAnswers.filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.question.toLowerCase().includes(q) ||
      item.user_answer.toLowerCase().includes(q) ||
      item.topic.toLowerCase().includes(q) ||
      item.focus_area.toLowerCase().includes(q)
    );
  });

  const pageCount = Math.ceil(total / limit);

  return (
    <div className={PAGE_CLASS}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5 mr-2" />
            返回
          </Button>
          <div>
            <h1 className="text-2xl font-bold">错题集</h1>
            <p className="text-gray-500 text-sm mt-1">复习答错的题目，巩固薄弱知识点</p>
          </div>
        </div>
        <Badge variant="outline" className="text-lg">
          <TrendingDown className="w-4 h-4 mr-1" />
          {total} 道错题
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Filter className="w-4 h-4" />
                筛选条件
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">按领域筛选</label>
                <select
                  value={selectedTopic}
                  onChange={(e) => {
                    setSelectedTopic(e.target.value);
                    setCurrentPage(0);
                  }}
                  className="w-full px-3 py-2 rounded-md border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">全部领域</option>
                  {topicOptions.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.name} ({topics.find((tc) => tc.topic === t.key)?.count || 0})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">搜索题目</label>
                <Input
                  placeholder="搜索题目内容..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9"
                  prefix={<Search className="w-4 h-4" />}
                />
              </div>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedTopic("");
                  setCurrentPage(0);
                  loadData();
                }}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                重置筛选
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="w-4 h-4" />
                错题分布
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {topics.map((t) => (
                  <div key={t.topic} className="flex items-center justify-between">
                    <span className="text-sm">{topicOptions.find((to) => to.key === t.topic)?.name || t.topic}</span>
                    <Badge variant="secondary">{t.count}</Badge>
                  </div>
                ))}
                {topics.length === 0 && (
                  <p className="text-sm text-gray-500 text-center py-4">暂无错题数据</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3">
          <div className="space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto pr-2">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6 space-y-4">
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </CardContent>
                </Card>
              ))
            ) : filteredAnswers.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Target className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">暂无错题</h3>
                  <p className="text-gray-500">继续练习，错题会自动收集到这里</p>
                </CardContent>
              </Card>
            ) : (
              filteredAnswers.map((item) => (
                <Card
                  key={item.id}
                  className={cn(
                    "transition-all duration-200",
                    expandedId === item.id ? "ring-2 ring-blue-500" : ""
                  )}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className="text-xs">
                            <Tag className="w-3 h-3 mr-1" />
                            {topicOptions.find((t) => t.key === item.topic)?.name || item.topic}
                          </Badge>
                          <Badge className={DIFFICULTY_COLORS[item.difficulty]}>
                            {DIFFICULTY_LABELS[item.difficulty]}
                          </Badge>
                          <Badge className={cn("text-xs", SCORE_COLORS[item.score])}>
                            得分: {item.score}/10
                            {item.raw_score !== undefined && item.raw_score !== item.score && (
                              <span className="ml-1 text-gray-400">(原始: {item.raw_score})</span>
                            )}
                          </Badge>
                        </div>
                        <h3 className="font-medium text-base leading-relaxed mb-3 line-clamp-2">
                          {item.question}
                        </h3>
                        <p className="text-sm text-gray-500 mb-2">
                          <CalendarDays className="w-3 h-3 inline mr-1" />
                          {item.created_at?.split(" ")[0]}
                        </p>
                        {item.focus_area && (
                          <p className="text-sm text-blue-600">考察点: {item.focus_area}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                        >
                          <ChevronRight
                            className={cn(
                              "w-4 h-4 transition-transform",
                              expandedId === item.id && "rotate-90"
                            )}
                          />
                          详情
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleRetry(item)}
                        >
                          <RotateCcw className="w-4 h-4 mr-1" />
                          重做
                        </Button>
                      </div>
                    </div>

                    {expandedId === item.id && (
                      <div className="mt-4 pt-4 border-t space-y-4">
                        <div>
                          <h4 className="text-sm font-medium text-gray-700 mb-2">你的回答</h4>
                          <div className="bg-gray-50 p-3 rounded-lg text-sm text-gray-600">
                            {item.user_answer || "未作答"}
                          </div>
                        </div>

                        <div>
                          <h4 className="text-sm font-medium text-gray-700 mb-2">点评</h4>
                          <div className="bg-orange-50 p-3 rounded-lg text-sm text-gray-700">
                            <ReactMarkdown>{item.assessment}</ReactMarkdown>
                          </div>
                        </div>

                        {item.improvement && (
                          <div>
                            <h4 className="text-sm font-medium text-gray-700 mb-2">改进建议</h4>
                            <div className="bg-blue-50 p-3 rounded-lg text-sm text-gray-700">
                              <ReactMarkdown>{item.improvement}</ReactMarkdown>
                            </div>
                          </div>
                        )}

                        {item.key_missing && item.key_missing.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium text-gray-700 mb-2">遗漏的关键点</h4>
                            <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                              {item.key_missing.map((key, idx) => (
                                <li key={idx}>{key}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {item.reference_answer && (
                          <div>
                            <h4 className="text-sm font-medium text-gray-700 mb-2">
                              <BookOpen className="w-4 h-4 inline mr-1" />
                              参考答案
                            </h4>
                            <div className="bg-green-50 p-3 rounded-lg text-sm text-gray-700">
                              <ReactMarkdown>{item.reference_answer}</ReactMarkdown>
                            </div>
                          </div>
                        )}

                        {item.weak_point && (
                          <div>
                            <h4 className="text-sm font-medium text-red-600 mb-2">薄弱点</h4>
                            <p className="text-sm text-red-500">{item.weak_point}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}

            {!loading && filteredAnswers.length > 0 && pageCount > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === 0}
                  onClick={() => setCurrentPage(currentPage - 1)}
                >
                  <ArrowLeft className="w-4 h-4" />
                </Button>
                {Array.from({ length: pageCount }).map((_, i) => (
                  <Button
                    key={i}
                    variant={currentPage === i ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentPage(i)}
                  >
                    {i + 1}
                  </Button>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === pageCount - 1}
                  onClick={() => setCurrentPage(currentPage + 1)}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
