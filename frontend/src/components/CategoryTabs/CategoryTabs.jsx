import { useMail } from "../../context/MailContext";

const tabs = [["All", null], ["Primary", "CATEGORY_PERSONAL"], ["Promotions", "CATEGORY_PROMOTIONS"],
  ["Social", "CATEGORY_SOCIAL"], ["Updates", "CATEGORY_UPDATES"], ["Forums", "CATEGORY_FORUMS"]];

export default function CategoryTabs() {
  const { currentCategory, setCurrentCategory } = useMail();
  return (
    <nav className="notebook-categories" aria-label="Inbox categories">
      {tabs.map(([label, value]) => (
        <button key={label} type="button" aria-pressed={currentCategory === value} onClick={() => setCurrentCategory(value)}>{label}</button>
      ))}
    </nav>
  );
}
