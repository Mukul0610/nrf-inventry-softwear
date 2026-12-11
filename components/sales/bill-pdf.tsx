"use client";

import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { SHOP_DETAILS } from "@/lib/constants";
import { formatDate, formatDay, formatIndianNumber, numberToIndianWords } from "@/lib/format";
import type { PrintableBillData } from "./bill-types";

function formatPdfRs(value: number): string {
  return `Rs. ${formatIndianNumber(value)}`;
}

const styles = StyleSheet.create({
  page: {
    padding: 28,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#111827",
    backgroundColor: "#FFFFFF",
  },
  outerBox: {
    borderWidth: 1.2,
    borderColor: "#111827",
  },
  header: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1.2,
    borderBottomColor: "#111827",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
  },
  billTitle: {
    fontSize: 8.5,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: "#4B5563",
    marginBottom: 4,
  },
  shopName: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
    textAlign: "center",
  },
  shopMobile: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#1F2937",
    marginTop: 4,
  },
  metaRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#111827",
  },
  metaColLeft: {
    width: "58%",
    padding: 10,
    borderRightWidth: 1,
    borderRightColor: "#111827",
  },
  metaColRight: {
    width: "42%",
    padding: 10,
  },
  metaLabel: {
    fontSize: 8,
    textTransform: "uppercase",
    color: "#6B7280",
    marginBottom: 2,
  },
  metaValueBold: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
  },
  metaSubText: {
    fontSize: 9,
    color: "#374151",
    marginTop: 2,
  },
  metaLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 3,
  },
  metaLineLabel: {
    fontSize: 9,
    color: "#4B5563",
  },
  metaLineValue: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6",
    borderBottomWidth: 1,
    borderBottomColor: "#111827",
    paddingVertical: 7,
    paddingHorizontal: 6,
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.6,
    borderBottomColor: "#D1D5DB",
    paddingVertical: 6.5,
    paddingHorizontal: 6,
    fontSize: 9.5,
  },
  colSno: { width: "7%", textAlign: "center" },
  colItem: { width: "37%", paddingRight: 6 },
  colPairs: { width: "12%", textAlign: "center" },
  colSize: { width: "14%", textAlign: "center" },
  colRate: { width: "15%", textAlign: "right" },
  colAmount: { width: "15%", textAlign: "right", fontFamily: "Helvetica-Bold" },
  summaryWrapper: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#111827",
  },
  summaryLeft: {
    width: "54%",
    padding: 10,
    borderRightWidth: 1,
    borderRightColor: "#111827",
    justifyContent: "space-between",
  },
  summaryRight: {
    width: "46%",
    padding: 10,
  },
  wordsLabel: {
    fontSize: 8,
    textTransform: "uppercase",
    color: "#6B7280",
    marginBottom: 3,
  },
  wordsText: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
    lineHeight: 1.4,
  },
  totalPairsText: {
    fontSize: 9.5,
    color: "#374151",
    marginTop: 8,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
    fontSize: 9.5,
  },
  totalLabel: {
    color: "#374151",
  },
  totalValue: {
    fontFamily: "Helvetica-Bold",
    color: "#111827",
  },
  grandTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#111827",
    borderBottomWidth: 1,
    borderBottomColor: "#111827",
    paddingVertical: 6,
    marginVertical: 5,
    backgroundColor: "#F9FAFB",
    paddingHorizontal: 4,
  },
  grandTotalLabel: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
  },
  grandTotalValue: {
    fontSize: 11.5,
    fontFamily: "Helvetica-Bold",
  },
  paymentRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 3,
    fontSize: 9,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "#111827",
  },
  footerNote: {
    fontSize: 9,
    color: "#4B5563",
  },
  signatureBlock: {
    alignItems: "center",
    width: 150,
  },
  signatureLine: {
    width: 130,
    borderTopWidth: 0.8,
    borderTopColor: "#374151",
    marginTop: 26,
    marginBottom: 4,
  },
  signatureText: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: "#1F2937",
  },
});

interface BillPdfDocumentProps {
  bill: PrintableBillData;
}

export function BillPdfDocument({ bill }: BillPdfDocumentProps) {
  const totalPairs = bill.items.reduce((sum, item) => sum + item.quantity, 0);
  const grandTotalWords = numberToIndianWords(bill.grandTotal);

  return (
    <Document title={`Bill-${bill.invoiceNumber}`} author={SHOP_DETAILS.name}>
      <Page size="A4" style={styles.page}>
        <View style={styles.outerBox}>
          {/* Shop Header */}
          <View style={styles.header}>
            <Text style={styles.billTitle}>Cash / Credit Memo</Text>
            <Text style={styles.shopName}>{SHOP_DETAILS.name}</Text>
            <Text style={styles.shopMobile}>Mobile: {SHOP_DETAILS.mobile}</Text>
          </View>

          {/* Customer & Bill Metadata */}
          <View style={styles.metaRow}>
            <View style={styles.metaColLeft}>
              <Text style={styles.metaLabel}>Customer Name</Text>
              <Text style={styles.metaValueBold}>{bill.customerName}</Text>
              {bill.customerBusinessName ? (
                <Text style={styles.metaSubText}>{bill.customerBusinessName}</Text>
              ) : null}
              {bill.customerPhone ? (
                <Text style={styles.metaSubText}>Phone: {bill.customerPhone}</Text>
              ) : null}
              {bill.customerAddress ? (
                <Text style={styles.metaSubText}>{bill.customerAddress}</Text>
              ) : null}
              {bill.customerGstin ? (
                <Text style={styles.metaSubText}>GSTIN: {bill.customerGstin}</Text>
              ) : null}
            </View>

            <View style={styles.metaColRight}>
              <View style={styles.metaLine}>
                <Text style={styles.metaLineLabel}>Bill No:</Text>
                <Text style={styles.metaLineValue}>{bill.invoiceNumber}</Text>
              </View>
              <View style={styles.metaLine}>
                <Text style={styles.metaLineLabel}>Date:</Text>
                <Text style={styles.metaLineValue}>{formatDate(bill.saleDate)}</Text>
              </View>
              <View style={styles.metaLine}>
                <Text style={styles.metaLineLabel}>Day:</Text>
                <Text style={styles.metaLineValue}>{formatDay(bill.saleDate)}</Text>
              </View>
              <View style={styles.metaLine}>
                <Text style={styles.metaLineLabel}>Status:</Text>
                <Text style={styles.metaLineValue}>{bill.paymentStatus}</Text>
              </View>
            </View>
          </View>

          {/* Items Table */}
          <View style={styles.tableHeader}>
            <Text style={styles.colSno}>#</Text>
            <Text style={styles.colItem}>Item Name</Text>
            <Text style={styles.colPairs}>Pairs</Text>
            <Text style={styles.colSize}>Size</Text>
            <Text style={styles.colRate}>Rate</Text>
            <Text style={styles.colAmount}>Amount</Text>
          </View>

          {bill.items.map((item, idx) => (
            <View key={item.id} style={styles.tableRow}>
              <Text style={styles.colSno}>{idx + 1}</Text>
              <Text style={styles.colItem}>{item.productName}</Text>
              <Text style={styles.colPairs}>{item.quantity}</Text>
              <Text style={styles.colSize}>{item.size}</Text>
              <Text style={styles.colRate}>{formatPdfRs(item.rate)}</Text>
              <Text style={styles.colAmount}>{formatPdfRs(item.total)}</Text>
            </View>
          ))}

          {/* Summary & Grand Total in Words */}
          <View style={styles.summaryWrapper}>
            <View style={styles.summaryLeft}>
              <View>
                <Text style={styles.wordsLabel}>Grand Total (In Words)</Text>
                <Text style={styles.wordsText}>{grandTotalWords}</Text>
              </View>
              <Text style={styles.totalPairsText}>Total Pairs: {totalPairs}</Text>
            </View>

            <View style={styles.summaryRight}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Subtotal</Text>
                <Text style={styles.totalValue}>{formatPdfRs(bill.subtotal)}</Text>
              </View>

              {bill.discountAmount > 0 && (
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Discount</Text>
                  <Text style={styles.totalValue}>-{formatPdfRs(bill.discountAmount)}</Text>
                </View>
              )}

              {bill.cgst > 0 && (
                <>
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>CGST</Text>
                    <Text style={styles.totalValue}>{formatPdfRs(bill.cgst)}</Text>
                  </View>
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>SGST</Text>
                    <Text style={styles.totalValue}>{formatPdfRs(bill.sgst)}</Text>
                  </View>
                </>
              )}

              {bill.igst > 0 && (
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>IGST</Text>
                  <Text style={styles.totalValue}>{formatPdfRs(bill.igst)}</Text>
                </View>
              )}

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Logistic Rent</Text>
                <Text style={styles.totalValue}>{formatPdfRs(bill.logisticRent)}</Text>
              </View>

              {bill.roundOff !== 0 && (
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Round Off</Text>
                  <Text style={styles.totalValue}>{formatPdfRs(bill.roundOff)}</Text>
                </View>
              )}

              <View style={styles.grandTotalRow}>
                <Text style={styles.grandTotalLabel}>Grand Total</Text>
                <Text style={styles.grandTotalValue}>{formatPdfRs(bill.grandTotal)}</Text>
              </View>

              <View style={styles.paymentRow}>
                <Text style={styles.totalLabel}>Paid Amount</Text>
                <Text style={styles.totalValue}>{formatPdfRs(bill.paidAmount)}</Text>
              </View>

              {bill.balanceAmount > 0 && (
                <View style={styles.paymentRow}>
                  <Text style={styles.totalLabel}>Balance Due</Text>
                  <Text style={styles.totalValue}>{formatPdfRs(bill.balanceAmount)}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footerRow}>
            <Text style={styles.footerNote}>{SHOP_DETAILS.footer}</Text>
            <View style={styles.signatureBlock}>
              <View style={styles.signatureLine} />
              <Text style={styles.signatureText}>For {SHOP_DETAILS.name}</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
