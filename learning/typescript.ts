// A type alias describes the shape of a value. string and number are built-in types.
type Student = {
  id: string;
  name: string;
  gpa?: number; // ? means this field may be missing.
};

// An interface describes an object's fields too; use it for the company example.
interface Company {
  id: string;
  name: string;
  minimumGpa: number;
}

// A union lets a value be one of a fixed set of strings.
type Eligibility = "eligible" | "not-eligible" | "needs-review";

const students: Student[] = [
  { id: "s1", name: "Asha", gpa: 3.6 },
  { id: "s2", name: "Dev" }, // GPA is optional.
];

const companies: Company[] = [
  { id: "c1", name: "Northstar Labs", minimumGpa: 3.2 },
];

function checkEligibility(student: Student, company: Company): Eligibility {
  if (student.gpa === undefined) {
    return "needs-review";
  }

  return student.gpa >= company.minimumGpa ? "eligible" : "not-eligible";
}

// <T> makes this function work with arrays of students, companies, or other types.
function firstItem<T>(items: T[]): T | undefined {
  return items[0];
}

// Promise<Company> describes a company that will be available asynchronously.
async function findCompany(id: string): Promise<Company> {
  const company = companies.find((item) => item.id === id);

  if (company === undefined) {
    throw new Error(`Company ${id} was not found`);
  }

  return company;
}

async function main(): Promise<void> {
  const student = firstItem(students);

  if (student === undefined) {
    console.log("No students to check.");
    return;
  }

  try {
    const company = await findCompany("c1");
    console.log(`${student.name}: ${checkEligibility(student, company)}`);
  } catch (error: unknown) {
    // A caught value can be anything, so narrow unknown before reading its message.
    if (error instanceof Error) {
      console.error(`Could not check eligibility: ${error.message}`);
    } else {
      console.error("Could not check eligibility because of an unknown error.");
    }
  }
}

void main();
