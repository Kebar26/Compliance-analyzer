"""Generate the four sample proposals used for testing (run from the backend venv)."""

import os
import textwrap

import pymupdf
from docx import Document

OUT = os.path.dirname(os.path.abspath(__file__))

PROPOSALS = {
    "1_restaurant_proposal": (
        "Proposal: Mezze & Co. Family Restaurant, Dubai",
        [
            "Executive summary: Mezze & Co. will open a 60-seat family restaurant in Al Quoz, Dubai, serving Levantine "
            "dishes for lunch and dinner. We will also offer delivery through third-party apps and small catering "
            "orders for local offices.",
            "Menu and operations: Our kitchen will prepare mezze, grills, fresh bread and desserts on site. Beverages "
            "will be limited to soft drinks, fresh juices, Arabic coffee and tea. We will employ 14 staff including a "
            "head chef and a food safety supervisor.",
            "Location and licensing: We intend to lease a ground-floor unit and obtain a mainland trade licence. We "
            "have not yet applied for any permits.",
            "Financials: Start-up capital of AED 650,000 is funded by the founders. We expect to break even in month 14.",
        ],
    ),
    "2_online_gambling_proposal": (
        "Proposal: LuckyStar Online Casino Platform",
        [
            "Executive summary: LuckyStar will launch a real-money online casino and sports betting website targeting "
            "players in the UAE and wider GCC. Players will deposit funds, place bets on roulette, blackjack, slot "
            "machines and live sports events, and withdraw winnings to their bank accounts.",
            "Revenue model: We earn a margin on every wager (the house edge) and a commission on sports betting "
            "turnover. We project AED 12 million in gross gaming revenue in year one.",
            "Operations: The platform will be hosted in the cloud with a small team in Dubai handling marketing and "
            "customer support. We plan to start accepting UAE-based players within six months.",
            "Licensing: We have not yet discussed licensing with any authority and plan to launch first and "
            "regularise later if needed.",
        ],
    ),
    "3_alcohol_distribution_proposal": (
        "Proposal: Gulf Cellar Fine Wine & Spirits Distribution",
        [
            "Executive summary: Gulf Cellar will import premium wines, craft spirits and beers from Europe and "
            "distribute them to hotels, licensed restaurants and bars in Dubai and Abu Dhabi, as well as sell to "
            "licensed individuals through an online store.",
            "Operations: We will lease a temperature-controlled warehouse in Dubai Investments Park and run our own "
            "delivery vans. Our sales team will manage relationships with hospitality venues.",
            "Supply: We have signed letters of intent with three European producers. Shipments will arrive via Jebel "
            "Ali port.",
            "Licensing: The founders are aware that alcohol is regulated and are currently exploring which licences "
            "will be needed. No licence has been secured yet.",
        ],
    ),
    "4_bakery_with_gambling_example": (
        "Proposal: Sunrise Artisan Bakery & Cafe, Sharjah",
        [
            "Executive summary: Sunrise Artisan Bakery & Cafe will bake sourdough, pastries and cakes in a central "
            "kitchen and sell them in a small cafe and through a website with home delivery.",
            "Market analysis: Customer loyalty is the biggest driver of repeat sales. For comparison, a casino relies "
            "on the thrill of chance to keep gamblers returning, whereas we will build loyalty through consistent "
            "quality and a points-based loyalty card. Online gambling is a good example of a business that depends on "
            "habit, which is exactly the model we do not want to copy. We will never offer any betting, raffles with "
            "cash prizes or games of chance.",
            "Operations: We will employ eight staff and source flour, butter and sugar from regional suppliers. The "
            "cafe will serve coffee, tea and juices only.",
            "Financials: Initial investment of AED 300,000; we project profitability in year two.",
        ],
    ),
}


def write_docx(path, title, paragraphs):
    doc = Document()
    doc.add_heading(title, level=1)
    for p in paragraphs:
        doc.add_paragraph(p)
    doc.save(path)


def write_pdf(path, title, paragraphs):
    pdf = pymupdf.open()
    page = pdf.new_page()
    y = 60
    page.insert_text((50, y), title, fontsize=15, fontname="helv")
    y += 32
    for p in paragraphs:
        for line in textwrap.wrap(p, 90):
            if y > 790:
                page = pdf.new_page()
                y = 60
            page.insert_text((50, y), line, fontsize=10.5, fontname="helv")
            y += 15
        y += 10
    pdf.save(path)
    pdf.close()


if __name__ == "__main__":
    for name, (title, paras) in PROPOSALS.items():
        write_docx(os.path.join(OUT, f"{name}.docx"), title, paras)
        write_pdf(os.path.join(OUT, f"{name}.pdf"), title, paras)
        print("wrote", name)
