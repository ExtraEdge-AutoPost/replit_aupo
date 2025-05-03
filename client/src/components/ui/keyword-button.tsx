type KeywordButtonProps = {
  keyword: string;
  index: number;
  selectedKeywords: Record<number, string[]>;
  handleKeywordSelect: (index: number, keyword: string) => void;
};

export const KeywordButton = ({
  keyword,
  index,
  selectedKeywords,
  handleKeywordSelect,
}: KeywordButtonProps) => {
  const isSelected = selectedKeywords[index]?.includes(keyword);
  return (
    <button
      className={`px-4 py-2 rounded-full text-sm font-medium ${
        isSelected ? "bg-gray-800 text-white" : "bg-gray-200 text-gray-800"
      }`}
      onClick={() => handleKeywordSelect(index, keyword)}
    >
      {keyword}
    </button>
  );
};
