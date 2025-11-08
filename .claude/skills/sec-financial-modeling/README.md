# SEC Financial Modeling Skill

A comprehensive Claude skill for building institutional-quality, integrated 3-statement financial models using SEC EDGAR data.

## What This Skill Does

This skill enables Claude to build professional-grade financial models for public companies by:

1. **Extracting historical data** (3-5 years) from SEC filings (10-K, 10-Q)
2. **Pulling operational KPIs** and business metrics
3. **Building integrated financial statements** (Income Statement, Balance Sheet, Cash Flow)
4. **Creating 5-year projections** using formula-driven methodology
5. **Ensuring full integration** between all three statements

## Key Features

- ✅ **Historical Period**: 3-5 years of actual data from SEC EDGAR
- ✅ **Projection Period**: 5-year forward projections (100% formula-driven)
- ✅ **Bottom-Up Revenue Build**: KPI-based revenue modeling
- ✅ **Full Integration**: All three statements linked and balanced
- ✅ **Support Schedules**: PP&E, Debt, Working Capital, Stock-Based Comp
- ✅ **Validation Checks**: Ensures model balances and integrates properly
- ✅ **Industry-Specific**: Adapts to company's disclosed KPIs

## Core Principle

**Projections = Historical Figure × Assumption**

Every projected line item references:
1. A historical base figure (from Years 1-5 actuals)
2. An assumption driver (from Assumptions tab)

**No hardcoded values in projection years** - everything is formula-driven.

## Model Structure

```
📊 Financial Model Workbook
│
├── 📋 Summary/Dashboard
│   └── Key metrics and outputs
│
├── ⚙️ Assumptions
│   └── All projection drivers
│
├── 📈 Revenue Build
│   └── Bottom-up KPI-based revenue model
│
├── 💰 Income Statement
│   └── Years 1-5 (actuals) + Years 6-10 (projections)
│
├── 📊 Balance Sheet
│   └── Years 1-5 (actuals) + Years 6-10 (projections)
│
├── 💵 Cash Flow Statement
│   └── Years 1-5 (actuals) + Years 6-10 (projections)
│
└── 📑 Support Schedules
    ├── PP&E / Depreciation
    ├── Debt Schedule
    ├── Working Capital
    ├── Stock-Based Compensation
    └── Integration Checks
```

## How to Use

### 1. Activate the Skill

The skill activates automatically when you request financial modeling tasks, or you can explicitly invoke it.

### 2. Provide Company Information

Claude will ask for:
- Company name or ticker symbol
- Industry/sector
- Any specific focus areas or questions
- Desired historical period (default: 5 years)
- Desired projection period (default: 5 years)

### 3. Data Collection

Claude will:
- Look up the company in SEC EDGAR
- Retrieve 10-K and 10-Q filings
- Extract financial statements (all line items)
- Extract operational KPIs and business metrics
- Calculate historical trends and metrics

### 4. Model Building

Claude will build:
- Assumptions tab (prepopulated with historical trends)
- Revenue Build (bottom-up from KPIs)
- Three integrated financial statements
- Support schedules (PP&E, Debt, Working Capital, etc.)
- Summary dashboard

### 5. Validation & Delivery

Claude will:
- Validate all integration points
- Ensure formulas are correct
- Check that Balance Sheet balances
- Verify Cash Flow ties to Balance Sheet cash
- Deliver the model with documentation

## Example Use Cases

### SaaS Company
- **KPIs**: Subscribers, ARR, ARPU, churn, net retention
- **Revenue Build**: Subscribers × ARPU
- **Focus**: Rule of 40, CAC payback, unit economics

### Retail Company
- **KPIs**: Store count, comp sales, sales per sq ft
- **Revenue Build**: Stores × Sales per Store × (1 + Comp Growth)
- **Focus**: Store economics, ROIC, inventory turns

### Manufacturing Company
- **KPIs**: Units produced, capacity utilization, pricing
- **Revenue Build**: Units × Price per Unit by segment
- **Focus**: Operating leverage, margin expansion

### Media/Entertainment
- **KPIs**: Subscribers, ARPU, churn, content spend
- **Revenue Build**: Subscribers × ARPU by tier
- **Focus**: Content ROI, subscriber growth, FCF inflection

## Output Format

Claude will provide:
- **Excel file** (if xlsx skill available) with proper formulas and cell references
- **Detailed structure** in markdown format with all formulas documented
- **Documentation** of assumptions, methodology, and sources
- **Key insights** from historical analysis
- **Suggestions** for sensitivity analysis

## Technical Details

### Data Sources
- **Primary**: SEC EDGAR API and XBRL data
- **Secondary**: Management Discussion & Analysis (MD&A), segment reports, footnotes

### Integration Points
1. Net Income → Retained Earnings → Cash Flow Statement
2. Balance Sheet changes → Working capital section of Cash Flow
3. Ending Cash from Cash Flow → Cash on Balance Sheet
4. Support schedules → Main statements (PP&E, Debt, etc.)

### Validation Checks
- Assets = Liabilities + Equity (every period)
- Cash Flow ending cash = Balance Sheet cash
- Retained Earnings roll-forward
- Net PP&E from schedule = Balance Sheet PP&E
- Debt from schedule = Balance Sheet debt

## File Structure

```
.claude/skills/sec-financial-modeling/
├── SKILL.md              # Main skill definition (instructions for Claude)
├── README.md             # This file (documentation for users)
└── scripts/
    └── sec_data_fetcher.py    # Helper script for SEC data extraction
```

## Requirements

- Internet access for SEC EDGAR API
- Python 3.x (for optional helper scripts)
- Requests library (for SEC API calls)
- Excel or similar spreadsheet software (for model usage)

## Best Practices

1. **Verify Company**: Always confirm the correct company before extracting data
2. **Check Fiscal Year**: Note company's fiscal year end for proper period mapping
3. **Document Sources**: Note which SEC filing each data point came from
4. **Reasonable Assumptions**: Base projections on historical trends unless justified
5. **Test Flexibility**: Change assumptions to ensure model updates correctly
6. **Validate Integration**: Always run integration checks before finalizing

## Limitations

- Requires company to have SEC filings (public companies only)
- Historical data limited to what's disclosed in filings
- Some operational KPIs may not be disclosed consistently across all periods
- Model quality depends on quality and consistency of SEC disclosures
- Complex corporate structures may require additional modeling considerations

## Support & Troubleshooting

### Common Issues

**Issue**: Can't find company in SEC database
- **Solution**: Try different variations of company name, or use ticker symbol

**Issue**: Missing historical KPIs
- **Solution**: Check investor presentations, use proxy metrics, document gaps

**Issue**: Balance Sheet won't balance
- **Solution**: Check Retained Earnings, verify cash flow calculations, use cash as plug

**Issue**: Circular references (e.g., cash affects interest income)
- **Solution**: Use iterative calculation or calculate interest on beginning cash

## Version History

- **v1.0** (2025-11-08): Initial release
  - Full 3-statement integration
  - SEC EDGAR data extraction
  - Bottom-up revenue modeling
  - Support schedules
  - Validation checks

## License

This skill is part of the Auto-GPT project. See the main repository for license information.

## Contributing

To improve this skill:
1. Edit `SKILL.md` to update Claude's instructions
2. Update this README.md if user-facing documentation changes
3. Add helper scripts to `scripts/` directory as needed
4. Test thoroughly with different companies and industries
5. Submit pull request with clear description of changes

## Resources

- [SEC EDGAR Database](https://www.sec.gov/edgar)
- [SEC Developer Resources](https://www.sec.gov/developer)
- [XBRL US GAAP Taxonomy](https://xbrl.us/xbrl-taxonomy/)
- [Financial Modeling Best Practices](https://www.cfainstitute.org/)

---

**Note**: This skill produces institutional-quality models, but always review outputs for accuracy and appropriateness for your specific use case. SEC data quality varies by company, and models should be validated before use in decision-making.
