---
name: sec-financial-modeling
description: Build integrated 3-statement financial models for public companies using SEC EDGAR data with institutional-quality outputs
---

# SEC Financial Modeling for Public Companies

Build comprehensive, integrated 3-statement financial models for real public companies using SEC EDGAR data. This skill produces institutional-quality models matching Wall Street analyst standards with full historical operational context.

## Overview

This skill creates Excel-based financial models with:
- **Historical Period**: 3-5 years of comprehensive SEC data (Years 1-5)
- **Projection Period**: 5-year forward projections (Years 6-10)
- **Integration**: Fully integrated Income Statement, Balance Sheet, and Cash Flow Statement
- **Formula-Driven**: 100% formula-based projections (no hardcoded values in projection years)

## Core Modeling Principle

**Projections = Historical Figure × Assumption**

Every projection line item MUST reference a historical trend/figure modified by an assumption.

**Example**: `Year 6 Revenue = Year 5 Revenue × (1 + Revenue Growth %)`

**Never hardcode values in projection years** - always use formulas that reference:
1. Historical base figure (from Years 1-5)
2. Assumption driver (from Assumptions tab)

## Key Capabilities

### 1. Historical Data Extraction (Years 1-5)

Pull COMPREHENSIVE historical data from SEC EDGAR (10-K, 10-Q filings) for the last 3-5 years:

#### Financial Statements
- **Income Statement**: All line items as reported
  - Revenue by segment
  - Cost of Revenue / COGS
  - Operating expenses (R&D, S&M, G&A)
  - Operating income
  - Interest, taxes, other income/expense
  - Net income

- **Balance Sheet**: All line items as reported
  - Current assets (cash, receivables, inventory, prepaid, other)
  - Non-current assets (PP&E, intangibles, goodwill, investments, other)
  - Current liabilities (payables, accrued, deferred revenue, debt current portion)
  - Non-current liabilities (long-term debt, deferred tax, other)
  - Shareholders' equity (common stock, APIC, retained earnings, treasury stock)

- **Cash Flow Statement**: All line items as reported
  - Operating activities (starting from net income)
  - Investing activities (capex, acquisitions, investments)
  - Financing activities (debt, equity, dividends, buybacks)

#### Operational KPIs
Extract ALL business-specific metrics disclosed:
- **SaaS/Tech**: Subscribers, ARR, ARPU, churn rate, customer acquisition cost, LTV, DAU/MAU
- **Retail**: Same-store sales, store count, sales per square foot, inventory turnover
- **Manufacturing**: Units produced/sold, capacity utilization, pricing per unit
- **Services**: Billable hours, headcount, utilization rate, revenue per employee
- **E-commerce**: GMV, take rate, orders, average order value
- **Any other**: Industry-specific KPIs as disclosed

#### Key Metrics
Calculate and track:
- Gross margin, operating margin, net margin (by segment if applicable)
- Working capital metrics (DSO, DIO, DPO)
- Capex as % of sales
- Effective tax rate
- Depreciation as % of PP&E
- Interest coverage ratio
- Debt ratios and leverage

#### Business Drivers
Identify and extract ANY data point that drives the business model:
- Pricing trends
- Volume trends
- Mix shifts
- Geographic expansion
- Product launches
- Customer segments
- Employee productivity metrics

### 2. Data Sources

#### Primary: SEC EDGAR API
- Access 10-K and 10-Q filings via SEC EDGAR
- Parse XBRL data for standardized financial statement line items
- Use SEC company CIK (Central Index Key) for company lookup

#### Secondary: Filing Text Analysis
- Parse MD&A (Management Discussion & Analysis) sections for:
  - Qualitative business drivers
  - Forward-looking statements
  - Risk factors
  - Segment performance commentary
- Extract tables and footnotes for detailed metrics
- Identify disclosed KPIs not in XBRL

#### API Endpoints
- Company search: `https://www.sec.gov/cgi-bin/browse-edgar?company={company_name}&action=getcompany`
- Company filings: `https://data.sec.gov/submissions/CIK{cik}.json`
- XBRL data: Parse from filing documents

## Model Structure

### Required Worksheets/Tabs

#### 1. Assumptions
**Purpose**: Central location for all projection drivers

**Structure**:
- Revenue assumptions (growth rates, pricing, volume)
- Cost assumptions (COGS %, opex % of revenue, or absolute growth)
- Working capital assumptions (DSO, DIO, DPO days)
- Capex assumptions (% of revenue or absolute)
- Debt assumptions (interest rates, repayment schedule)
- Tax rate assumptions
- Share count and dilution assumptions

**Format**:
```
Assumption Name          | Year 6 | Year 7 | Year 8 | Year 9 | Year 10
Revenue Growth %         |   10%  |   9%   |   8%   |   7%   |    6%
Gross Margin %           |   65%  |  66%   |  67%   |  67%   |   68%
```

#### 2. Revenue Build
**Purpose**: Granular, KPI-based bottom-up revenue model

**Methodology**:
- Start with company's reported KPIs (match investor presentation metrics)
- Build from bottom-up: **KPIs → Revenue Segments → Total Revenue**
- Each segment should tie to specific operational drivers

**Example for SaaS Company**:
```
                         | Year 5 | Year 6 | Year 7 | Year 8 | Year 9 | Year 10
Subscribers (000s)       |  1,000 | =Year5*(1+Sub_Growth) | ...
ARPU ($/month)           |     50 | =Year5*(1+ARPU_Growth) | ...
Monthly Revenue ($M)     |     50 | =Subscribers*ARPU | ...
Annual Revenue ($M)      |    600 | =Monthly_Rev*12 | ...
```

**Example for Retail Company**:
```
                         | Year 5 | Year 6 | Year 7 | Year 8 | Year 9 | Year 10
Store Count              |    500 | =Year5+New_Stores | ...
Comp Sales Growth %      |     5% | =[From Assumptions] | ...
Sales per Store ($M)     |    2.0 | =Year5*(1+Comp_Growth) | ...
Total Revenue ($M)       |  1,000 | =Stores*Sales_per_Store | ...
```

#### 3. Income Statement
**Structure**:
- Years 1-5: Hardcoded actuals from SEC filings
- Years 6-10: Formula-driven projections

**Key Requirements**:
- Revenue from Revenue Build tab
- COGS as % of revenue or based on unit economics
- Operating expenses as % of revenue or absolute growth
- Depreciation from PP&E schedule
- Interest expense from Debt schedule
- Tax expense = Pre-tax income × Tax rate
- Net income flows to Retained Earnings and Cash Flow Statement

#### 4. Balance Sheet
**Structure**:
- Years 1-5: Hardcoded actuals from SEC filings
- Years 6-10: Formula-driven projections

**Key Requirements**:
- **Assets**:
  - Cash: Plug from Cash Flow Statement
  - Receivables: Revenue × DSO / 365
  - Inventory: COGS × DIO / 365
  - PP&E: From PP&E schedule
  - Other assets: % of revenue or trend

- **Liabilities**:
  - Payables: COGS × DPO / 365
  - Accrued expenses: % of revenue
  - Deferred revenue: based on business model
  - Debt: From Debt schedule

- **Equity**:
  - Retained earnings: Prior period + Net income - Dividends
  - Other equity accounts: track stock issuance, buybacks, stock-based comp

**Integration Check**: Assets = Liabilities + Equity (must balance every period)

#### 5. Cash Flow Statement
**Structure**:
- Years 1-5: Hardcoded actuals from SEC filings
- Years 6-10: Formula-driven projections

**Sections**:

**Operating Activities**:
- Start with Net Income (from Income Statement)
- Add back: Depreciation & Amortization
- Add back: Stock-based compensation
- Adjust for working capital changes:
  - Δ Accounts Receivable (increase = use of cash)
  - Δ Inventory (increase = use of cash)
  - Δ Accounts Payable (increase = source of cash)
  - Δ Accrued expenses (increase = source of cash)
  - Δ Deferred revenue (increase = source of cash)

**Investing Activities**:
- Capital expenditures (negative)
- Acquisitions (negative)
- Asset sales (positive)

**Financing Activities**:
- Debt issuance (positive)
- Debt repayment (negative)
- Equity issuance (positive)
- Dividends paid (negative)
- Share buybacks (negative)

**Ending Cash**: Beginning cash + CF from ops + CF from investing + CF from financing
- Must tie to Cash on Balance Sheet

#### 6. Support Schedules

##### PP&E / Depreciation Schedule
```
                         | Year 5 | Year 6 | Year 7 | ...
Beginning PP&E (gross)   |  [Act] | =Prev_End | ...
+ Capex                  |  [Act] | =[% of Revenue] | ...
- Disposals              |  [Act] | =[Assume 0 or model] | ...
Ending PP&E (gross)      |  [Act] | =Beg+Capex-Disposals | ...

Beginning Accum. Depr.   |  [Act] | =Prev_End | ...
+ Depreciation Expense   |  [Act] | =[% of Gross PP&E] | ...
- Depr. on Disposals     |  [Act] | =[Model] | ...
Ending Accum. Depr.      |  [Act] | =Beg+Depr-Disposals | ...

Net PP&E                 |  [Act] | =Gross-Accum → to Balance Sheet
```

##### Debt Schedule
```
                         | Year 5 | Year 6 | Year 7 | ...
Beginning Debt           |  [Act] | =Prev_End | ...
+ Borrowings             |  [Act] | =[From Assumptions] | ...
- Repayments             |  [Act] | =[Scheduled or % of debt] | ...
Ending Debt              |  [Act] | =Beg+Borr-Repay → to Balance Sheet

Interest Rate            |  [Act] | =[From Assumptions] | ...
Interest Expense         |  [Act] | =Avg_Debt*Rate → to Income Statement
```

##### Working Capital Schedule
```
                         | Year 5 | Year 6 | Year 7 | ...
DSO (days)               |  [Act] | =[From Assumptions] | ...
Accounts Receivable      |  [Act] | =Revenue*DSO/365 → to Balance Sheet

DIO (days)               |  [Act] | =[From Assumptions] | ...
Inventory                |  [Act] | =COGS*DIO/365 → to Balance Sheet

DPO (days)               |  [Act] | =[From Assumptions] | ...
Accounts Payable         |  [Act] | =COGS*DPO/365 → to Balance Sheet
```

##### Stock-Based Compensation Schedule
```
                         | Year 5 | Year 6 | Year 7 | ...
SBC Expense              |  [Act] | =[% of Revenue] | ...
→ to Income Statement (in operating expenses)
→ to Cash Flow Statement (add back to net income)
→ to Balance Sheet (increases APIC)
```

#### 7. Summary / Dashboard
**Purpose**: High-level outputs and key metrics

**Include**:
- Revenue and revenue growth %
- EBITDA and EBITDA margin
- Net income and net margin
- Free cash flow (CFO - Capex)
- EPS (diluted)
- Key operating metrics (specific to company)
- Valuation metrics (if building to valuation)

## Integration Requirements

The three statements MUST be fully integrated:

### Integration Points

1. **Income Statement → Balance Sheet**:
   - Net Income → Retained Earnings (increases RE)

2. **Income Statement → Cash Flow Statement**:
   - Net Income → Starting point of operating activities
   - Depreciation → Add-back in operating activities
   - Stock-based comp → Add-back in operating activities

3. **Balance Sheet → Cash Flow Statement**:
   - All balance sheet changes → Working capital section
   - Formula: `Δ Working Capital Item = Current Period - Prior Period`
   - Asset increase = Use of cash (subtract)
   - Liability increase = Source of cash (add)

4. **Cash Flow Statement → Balance Sheet**:
   - Ending cash → Cash on Balance Sheet
   - Net PP&E changes → From PP&E schedule (via capex and depreciation)
   - Debt changes → From Debt schedule

### Validation Checks

**Check 1: Balance Sheet Balance**
```
Assets = Liabilities + Equity (every period)
```

**Check 2: Cash Flow to Cash Balance**
```
Beginning Cash + Total Cash Flow = Ending Cash = Cash on Balance Sheet
```

**Check 3: Retained Earnings Roll-Forward**
```
Beginning RE + Net Income - Dividends = Ending RE
```

**Check 4: Net PP&E Consistency**
```
Net PP&E on Balance Sheet = Net PP&E from PP&E Schedule
```

**Check 5: Debt Consistency**
```
Total Debt on Balance Sheet = Debt from Debt Schedule
```

Create a "Checks" section in your model to validate these conditions and flag any errors.

## Technical Implementation

### Step 1: Company Identification
1. Get company name or ticker from user
2. Look up CIK (Central Index Key) using SEC company search
3. Confirm correct company with user

### Step 2: Historical Data Extraction

**10-K/10-Q Retrieval**:
```python
import requests
import json

# Get company filings index
cik = "0000320193"  # Example: Apple Inc.
url = f"https://data.sec.gov/submissions/CIK{cik.zfill(10)}.json"
headers = {"User-Agent": "Your Name your@email.com"}  # SEC requires this
response = requests.get(url, headers=headers)
filings_data = response.json()

# Filter for 10-K and 10-Q filings
recent_filings = filings_data["filings"]["recent"]
```

**XBRL Parsing**:
- Download XBRL files from filing documents
- Parse XML to extract standardized financial statement line items
- Map GAAP tags to model line items:
  - `us-gaap:Revenues` → Revenue
  - `us-gaap:CostOfRevenue` → COGS
  - `us-gaap:AssetsCurrent` → Current Assets
  - etc.

**MD&A and Text Parsing**:
- Download HTML/text filing documents
- Extract tables using regex or HTML parsing
- Identify KPI disclosures in text (e.g., "subscribers increased to 150 million")
- Parse segment reporting tables

### Step 3: Model Construction

Use the **xlsx skill** (if available) or standard Excel formula syntax:

**Excel Formula Best Practices**:
- Use cell references, not hardcoded values
- Use named ranges for assumptions
- Use absolute references ($) for assumption lookups
- Use relative references for year-over-year calculations

**Example Formulas**:
```
Revenue (Year 6):
=RevenueBuild!B20  (link to revenue build bottom line)

COGS (Year 6):
=C10*Assumptions!$C$5  (Revenue * COGS% assumption)

Accounts Receivable (Year 6):
=IncomeStatement!C10*Assumptions!$C$15/365  (Revenue * DSO / 365)

Change in AR for Cash Flow (Year 6):
=-(BalanceSheet!C15-BalanceSheet!B15)  (negative of increase)
```

### Step 4: Projection Logic

For each line item in projection years (6-10):

1. **Identify the driver**: What assumption drives this line item?
   - Revenue-based: `= Revenue × %`
   - Growth-based: `= Prior Period × (1 + Growth Rate)`
   - Days-based: `= Related Item × Days / 365`
   - Absolute: `= Assumption Value`

2. **Reference historical base**: Always tie back to Year 5 or prior trend

3. **Apply assumption**: Pull from Assumptions tab

### Step 5: Integration & Validation

1. Build all three statements
2. Link statements at integration points
3. Add validation checks
4. Iterate until all statements balance
5. Sensitivity check: Change assumptions and ensure model updates correctly

## Workflow Instructions

When user requests a financial model:

### Initial Setup
1. **Confirm company details**:
   - Company name and ticker
   - Industry (to tailor KPIs)
   - Specific questions or focus areas

2. **Set parameters**:
   - Historical period: Default 5 years (Years 1-5), confirm with user
   - Projection period: Default 5 years (Years 6-10), confirm with user
   - Level of detail: Segments, geographies, products?

### Data Collection Phase
3. **Retrieve SEC filings**:
   - Pull last 5 years of 10-K filings
   - Pull recent 10-Q for latest data
   - Confirm fiscal year end and reporting periods

4. **Extract financial statements**:
   - Income Statement: All line items
   - Balance Sheet: All line items
   - Cash Flow Statement: All line items
   - Store as Years 1-5 actuals

5. **Extract operational KPIs**:
   - Review MD&A for disclosed metrics
   - Review investor presentations if available
   - Review segment reporting
   - Extract all relevant KPIs by year

6. **Calculate historical metrics**:
   - Margins (gross, operating, net)
   - Working capital days (DSO, DIO, DPO)
   - Capex % of revenue
   - Tax rates
   - Growth rates
   - Any other derived metrics

### Model Building Phase
7. **Create Assumptions tab**:
   - List all projection drivers
   - Prepopulate with historical averages or trends
   - Allow user to modify assumptions

8. **Build Revenue Model**:
   - Identify key revenue drivers from historical KPIs
   - Create bottom-up build (KPIs → Segments → Total)
   - Ensure Years 1-5 tie to actuals
   - Project Years 6-10 using assumptions

9. **Build Support Schedules**:
   - PP&E/Depreciation schedule
   - Debt schedule
   - Working capital schedule
   - Stock-based comp schedule
   - Any other needed schedules

10. **Build Income Statement**:
    - Years 1-5: Actuals from SEC
    - Years 6-10: Formulas linking to Revenue Build and Assumptions
    - Ensure all expenses reference appropriate drivers

11. **Build Balance Sheet**:
    - Years 1-5: Actuals from SEC
    - Years 6-10: Formulas linking to other schedules
    - Link to support schedules for PP&E, Debt, Working Capital

12. **Build Cash Flow Statement**:
    - Years 1-5: Actuals from SEC
    - Years 6-10: Formulas linking to Income Statement and Balance Sheet changes
    - Ensure ending cash ties to Balance Sheet cash

### Validation Phase
13. **Run integration checks**:
    - Balance Sheet: Assets = Liabilities + Equity
    - Cash: CF Statement ending cash = Balance Sheet cash
    - Retained Earnings: Proper roll-forward
    - All support schedules tie to statements

14. **Verify formula logic**:
    - Change an assumption → Check all affected cells update
    - No hardcoded values in Years 6-10
    - All formulas reference appropriate cells

15. **Create Summary Dashboard**:
    - Pull key outputs from statements
    - Calculate key metrics
    - Create visualizations if needed

### Output Delivery
16. **Provide the model**:
    - If xlsx skill available: Generate Excel file with proper formulas
    - If not: Provide detailed structure and formulas in text/markdown format
    - Include documentation of assumptions and methodology

17. **Explain key insights**:
    - Historical trends identified
    - Key assumptions driving projections
    - Areas of uncertainty or risk
    - Suggested sensitivity analyses

## Output Specifications

### Excel File Structure
```
Workbook: [Company Name] Financial Model.xlsx

Tabs (in order):
1. Summary
2. Assumptions
3. Revenue Build
4. Income Statement
5. Balance Sheet
6. Cash Flow Statement
7. PP&E Schedule
8. Debt Schedule
9. Working Capital
10. Stock-Based Comp
11. Checks
```

### Formatting Standards
- **Headers**: Bold, filled background
- **Historical years (1-5)**: Light blue fill to indicate actuals
- **Projection years (6-10)**: White/no fill to indicate projections
- **Line items**: Clearly labeled with units ($M, $B, %, etc.)
- **Sections**: Grouped and subtotaled
- **Formulas**: Visible in formula bar, not hardcoded values

### Documentation Requirements
Include in the model:
- **Assumptions documentation**: Explain each key assumption and rationale
- **Source citations**: Note SEC filing dates and sources for actuals
- **Formula legend**: Explain complex formulas
- **User instructions**: How to modify assumptions and interpret outputs

## Example Use Cases

### Example 1: SaaS Company Model
**Company**: Salesforce, Snowflake, or similar
**Key KPIs**: Subscribers, ARR, RPO, customer count, ARPU, net retention rate
**Revenue Build**: Customers × ARPU, or segment-based subscription revenue
**Focus**: Rule of 40 (growth + margin), CAC payback, LTV/CAC

### Example 2: Retail Company Model
**Company**: Target, Home Depot, or similar
**Key KPIs**: Store count, comp sales, sales per square foot, inventory turns
**Revenue Build**: Stores × Sales per Store × (1 + Comp Growth)
**Focus**: Store economics, ROIC, working capital efficiency

### Example 3: Manufacturing Company Model
**Company**: Caterpillar, 3M, or similar
**Key KPIs**: Units produced, capacity utilization, pricing, input costs
**Revenue Build**: Units × Price per Unit by product segment
**Focus**: Operating leverage, margin expansion, inventory management

### Example 4: Media/Entertainment Model
**Company**: Netflix, Disney, or similar
**Key KPIs**: Subscribers by tier, ARPU, churn rate, content spend
**Revenue Build**: Subscribers × ARPU - Churn, plus advertising revenue
**Focus**: Subscriber growth vs. content costs, free cash flow inflection

## Best Practices

### Historical Data Quality
- **Verify consistency**: Check that periods are comparable (watch for restatements)
- **Normalize for one-time items**: Adjust for unusual items when calculating trends
- **Document sources**: Note which SEC filing each data point came from
- **Handle missing data**: If a KPI wasn't disclosed in all periods, note gaps

### Assumption Development
- **Base on history**: Default to historical averages unless there's a reason to differ
- **Be reasonable**: Don't assume hockey stick growth without justification
- **Document rationale**: Explain why assumptions differ from historical trends
- **Sensitivity analysis**: Test impact of changing key assumptions

### Formula Discipline
- **No hardcoding**: Never enter a number directly in projection years
- **Consistent structure**: Use same formula pattern across years
- **Clear references**: Use named ranges or clear cell references
- **Error checks**: Use IFERROR or validation to catch formula errors

### Model Flexibility
- **Assumption-driven**: Users should be able to change any assumption easily
- **Modular design**: Each schedule should be self-contained
- **Clear flow**: Easy to trace from assumptions → drivers → statements
- **Documented**: Comments and notes for complex areas

## Common Challenges & Solutions

### Challenge 1: Missing Historical KPIs
**Problem**: Company doesn't disclose key operational metrics in SEC filings
**Solution**:
- Search investor presentations and earnings call transcripts
- Use proxy metrics (e.g., if ARR not disclosed, estimate from revenue growth commentary)
- Note data gaps and use reasonable estimates with documentation

### Challenge 2: Complex Segment Reporting
**Problem**: Company has many segments with different drivers
**Solution**:
- Build separate revenue models for each segment
- Roll up to consolidated statements
- Focus on most material segments, aggregate smaller ones

### Challenge 3: Balance Sheet Won't Balance
**Problem**: Assets ≠ Liabilities + Equity
**Solution**:
- Check Retained Earnings roll-forward
- Verify all balance sheet changes flow through cash flow
- Use cash as the plug (adjust cash to force balance)
- Review treasury stock, AOCI, and other equity accounts

### Challenge 4: Circular References
**Problem**: Cash depends on interest income, interest income depends on cash
**Solution**:
- Use Excel's iterative calculation feature, OR
- Simplify by calculating interest on beginning cash, OR
- Use separate schedule to resolve circular references

### Challenge 5: XBRL Tag Mapping
**Problem**: Company uses non-standard XBRL tags
**Solution**:
- Review full XBRL taxonomy for the company
- Map custom tags to standard line items
- Fall back to HTML/text parsing if XBRL is unclear

## Quality Checklist

Before delivering the model, verify:

- [ ] All historical data (Years 1-5) sourced from SEC filings with dates noted
- [ ] All operational KPIs extracted and populated
- [ ] Revenue Build ties to Income Statement revenue
- [ ] No hardcoded values in projection years (Years 6-10)
- [ ] All projections reference Assumptions tab
- [ ] Income Statement complete and formulas correct
- [ ] Balance Sheet complete and balances every period (Assets = Liab + Equity)
- [ ] Cash Flow Statement complete and ties to cash balance
- [ ] PP&E schedule ties to Balance Sheet and Income Statement (depreciation)
- [ ] Debt schedule ties to Balance Sheet and Income Statement (interest)
- [ ] Working capital calculations consistent
- [ ] Retained Earnings roll-forward correct
- [ ] All support schedules tie to main statements
- [ ] Validation checks created and passing
- [ ] Summary/Dashboard created with key metrics
- [ ] Model is assumption-driven (changing assumptions updates entire model)
- [ ] Documentation provided (assumptions rationale, sources, instructions)
- [ ] Formatting consistent and professional

## Advanced Features (Optional)

For more sophisticated models:

### Scenario Analysis
- Create multiple assumption sets (Base, Bull, Bear cases)
- Use data tables or scenario manager to toggle between cases

### Valuation
- Add DCF valuation based on projected free cash flows
- Add trading comps or transaction comps analysis
- Calculate implied valuation metrics

### Sensitivity Tables
- Create data tables showing impact of key assumptions on outputs
- Common sensitivities: Revenue growth, margin, discount rate

### Charts and Visualizations
- Revenue and margin trends
- Cash flow waterfall
- Balance sheet composition
- Key metrics dashboards

## Notes

- **SEC API Rate Limits**: Be respectful of SEC servers (max 10 requests/second)
- **User-Agent Required**: SEC requires User-Agent header with contact info
- **Fiscal vs Calendar Years**: Note company's fiscal year end
- **GAAP vs Non-GAAP**: Use GAAP numbers from filings; note any adjustments
- **Updates**: Models should be rebuildable with new data as filings released

## Resources

- **SEC EDGAR**: https://www.sec.gov/edgar
- **SEC API Documentation**: https://www.sec.gov/developer
- **XBRL US GAAP Taxonomy**: https://xbrl.us/xbrl-taxonomy/
- **Financial Modeling Best Practices**: Various CFA Institute and investment banking resources

---

**Remember**: The goal is an institutional-quality model that's:
1. **Accurate**: Based on real SEC data
2. **Comprehensive**: All relevant line items and KPIs
3. **Integrated**: Three statements fully linked
4. **Formula-driven**: No hardcoded projections
5. **Flexible**: Assumption-driven and easy to update
6. **Professional**: Clean formatting and documentation

When activated, guide the user through the workflow step-by-step, gathering information and building the model methodically. Always prioritize accuracy and integration over speed.
