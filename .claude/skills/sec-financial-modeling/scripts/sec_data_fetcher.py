#!/usr/bin/env python3
"""
SEC EDGAR Data Fetcher

Helper script for extracting financial data from SEC EDGAR filings.
Used in conjunction with the SEC Financial Modeling Claude skill.

Requirements:
    pip install requests

Usage:
    python sec_data_fetcher.py --company "Apple Inc" --years 5
    python sec_data_fetcher.py --cik 0000320193 --filing-type 10-K
"""

import argparse
import json
import re
import time
from typing import Dict, List, Optional
from datetime import datetime

try:
    import requests
except ImportError:
    print("Error: requests library not installed. Run: pip install requests")
    exit(1)


class SECDataFetcher:
    """Fetches financial data from SEC EDGAR."""

    BASE_URL = "https://data.sec.gov"
    SEARCH_URL = "https://www.sec.gov/cgi-bin/browse-edgar"

    def __init__(self, user_agent: str = "Financial Model Builder user@example.com"):
        """
        Initialize SEC data fetcher.

        Args:
            user_agent: User agent string (SEC requires contact info)
        """
        self.headers = {
            "User-Agent": user_agent,
            "Accept-Encoding": "gzip, deflate",
            "Host": "data.sec.gov"
        }
        self.session = requests.Session()
        self.session.headers.update(self.headers)

    def search_company(self, company_name: str) -> Optional[Dict]:
        """
        Search for a company by name and return CIK.

        Args:
            company_name: Company name to search

        Returns:
            Dictionary with company info including CIK
        """
        # Search using SEC's company search
        search_params = {
            "company": company_name,
            "action": "getcompany",
            "output": "json"
        }

        try:
            response = self.session.get(
                self.SEARCH_URL,
                params=search_params,
                timeout=10
            )

            if response.status_code == 200:
                # Parse response to extract CIK
                # Note: This is a simplified extraction
                content = response.text
                cik_match = re.search(r'CIK=(\d+)', content)

                if cik_match:
                    cik = cik_match.group(1).zfill(10)
                    return {
                        "company_name": company_name,
                        "cik": cik
                    }

            print(f"Company not found: {company_name}")
            return None

        except requests.exceptions.RequestException as e:
            print(f"Error searching for company: {e}")
            return None

    def get_company_filings(self, cik: str) -> Optional[Dict]:
        """
        Get all filings for a company.

        Args:
            cik: Company's CIK (Central Index Key)

        Returns:
            Dictionary with company filings data
        """
        cik = cik.zfill(10)  # Pad CIK to 10 digits
        url = f"{self.BASE_URL}/submissions/CIK{cik}.json"

        try:
            # Respect rate limits (max 10 requests/second)
            time.sleep(0.11)

            response = self.session.get(url, timeout=10)

            if response.status_code == 200:
                return response.json()
            else:
                print(f"Error fetching filings: HTTP {response.status_code}")
                return None

        except requests.exceptions.RequestException as e:
            print(f"Error fetching company filings: {e}")
            return None

    def filter_filings(
        self,
        filings_data: Dict,
        filing_type: str = "10-K",
        num_filings: int = 5
    ) -> List[Dict]:
        """
        Filter filings by type and return most recent N filings.

        Args:
            filings_data: Raw filings data from get_company_filings
            filing_type: Type of filing (10-K, 10-Q, etc.)
            num_filings: Number of recent filings to return

        Returns:
            List of filing dictionaries
        """
        if not filings_data or "filings" not in filings_data:
            return []

        recent = filings_data["filings"]["recent"]

        # Filter by filing type
        filtered_filings = []
        for i, form in enumerate(recent["form"]):
            if form == filing_type:
                filing = {
                    "form": form,
                    "filing_date": recent["filingDate"][i],
                    "accession_number": recent["accessionNumber"][i],
                    "primary_document": recent["primaryDocument"][i],
                    "report_date": recent["reportDate"][i]
                }
                filtered_filings.append(filing)

        # Return most recent N filings
        return filtered_filings[:num_filings]

    def get_filing_url(self, cik: str, accession_number: str, document: str) -> str:
        """
        Construct URL to filing document.

        Args:
            cik: Company's CIK
            accession_number: Filing accession number
            document: Primary document filename

        Returns:
            URL to filing document
        """
        cik = cik.zfill(10)
        accession_no_dashes = accession_number.replace("-", "")
        return f"{self.BASE_URL}/Archives/edgar/data/{cik}/{accession_no_dashes}/{document}"

    def get_company_facts(self, cik: str) -> Optional[Dict]:
        """
        Get company facts (XBRL data) for a company.

        Args:
            cik: Company's CIK

        Returns:
            Dictionary with company facts (standardized financial data)
        """
        cik = cik.zfill(10)
        url = f"{self.BASE_URL}/api/xbrl/companyfacts/CIK{cik}.json"

        try:
            time.sleep(0.11)  # Rate limiting

            response = self.session.get(url, timeout=10)

            if response.status_code == 200:
                return response.json()
            else:
                print(f"Error fetching company facts: HTTP {response.status_code}")
                return None

        except requests.exceptions.RequestException as e:
            print(f"Error fetching company facts: {e}")
            return None

    def extract_financial_data(self, company_facts: Dict, concept: str) -> List[Dict]:
        """
        Extract specific financial concept data.

        Args:
            company_facts: Company facts data from get_company_facts
            concept: XBRL concept/tag (e.g., 'Revenues', 'Assets')

        Returns:
            List of data points for the concept
        """
        if not company_facts or "facts" not in company_facts:
            return []

        # Look in us-gaap taxonomy
        us_gaap = company_facts["facts"].get("us-gaap", {})

        if concept not in us_gaap:
            print(f"Concept '{concept}' not found in company facts")
            return []

        concept_data = us_gaap[concept]

        # Return units (usually USD)
        if "units" in concept_data:
            # Typically we want USD data
            if "USD" in concept_data["units"]:
                return concept_data["units"]["USD"]
            elif "USD/shares" in concept_data["units"]:
                return concept_data["units"]["USD/shares"]
            else:
                # Return first available unit
                first_unit = list(concept_data["units"].keys())[0]
                return concept_data["units"][first_unit]

        return []

    def get_annual_data(self, data_points: List[Dict], num_years: int = 5) -> List[Dict]:
        """
        Filter for annual data points (from 10-K filings).

        Args:
            data_points: List of data points from extract_financial_data
            num_years: Number of recent years to return

        Returns:
            List of annual data points
        """
        # Filter for 10-K filings (annual)
        annual = [dp for dp in data_points if dp.get("form") == "10-K"]

        # Sort by filing date (most recent first)
        annual_sorted = sorted(
            annual,
            key=lambda x: x.get("filed", ""),
            reverse=True
        )

        # Return most recent N years
        return annual_sorted[:num_years]


def main():
    """Main function for command-line usage."""
    parser = argparse.ArgumentParser(
        description="Fetch financial data from SEC EDGAR"
    )
    parser.add_argument(
        "--company",
        help="Company name to search"
    )
    parser.add_argument(
        "--cik",
        help="Company CIK (if known)"
    )
    parser.add_argument(
        "--filing-type",
        default="10-K",
        help="Filing type (10-K, 10-Q, etc.)"
    )
    parser.add_argument(
        "--years",
        type=int,
        default=5,
        help="Number of years of data to fetch"
    )
    parser.add_argument(
        "--user-agent",
        default="Financial Model Builder user@example.com",
        help="User agent string (include your email)"
    )
    parser.add_argument(
        "--output",
        help="Output JSON file path"
    )

    args = parser.parse_args()

    # Initialize fetcher
    fetcher = SECDataFetcher(user_agent=args.user_agent)

    # Get CIK
    cik = args.cik
    if not cik and args.company:
        print(f"Searching for company: {args.company}")
        company_info = fetcher.search_company(args.company)
        if company_info:
            cik = company_info["cik"]
            print(f"Found CIK: {cik}")
        else:
            print("Company not found")
            return

    if not cik:
        print("Error: Must provide either --company or --cik")
        return

    # Get filings
    print(f"\nFetching filings for CIK {cik}...")
    filings_data = fetcher.get_company_filings(cik)

    if not filings_data:
        print("Error fetching filings data")
        return

    # Filter filings
    filings = fetcher.filter_filings(
        filings_data,
        filing_type=args.filing_type,
        num_filings=args.years
    )

    print(f"\nFound {len(filings)} {args.filing_type} filings:")
    for filing in filings:
        print(f"  - {filing['filing_date']}: {filing['report_date']}")
        print(f"    URL: {fetcher.get_filing_url(cik, filing['accession_number'], filing['primary_document'])}")

    # Get company facts (XBRL data)
    print(f"\nFetching company facts (XBRL data)...")
    company_facts = fetcher.get_company_facts(cik)

    if company_facts:
        print("Successfully retrieved company facts")

        # Example: Extract revenue data
        revenue_data = fetcher.extract_financial_data(company_facts, "Revenues")
        annual_revenue = fetcher.get_annual_data(revenue_data, num_years=args.years)

        if annual_revenue:
            print(f"\nAnnual Revenue (last {args.years} years):")
            for dp in annual_revenue:
                date = dp.get("end", "Unknown")
                value = dp.get("val", 0)
                print(f"  {date}: ${value:,.0f}")

        # Save to file if requested
        if args.output:
            output_data = {
                "cik": cik,
                "company_name": filings_data.get("name", "Unknown"),
                "filings": filings,
                "company_facts": company_facts
            }

            with open(args.output, 'w') as f:
                json.dump(output_data, f, indent=2)

            print(f"\nData saved to: {args.output}")
    else:
        print("Error fetching company facts")


if __name__ == "__main__":
    main()
